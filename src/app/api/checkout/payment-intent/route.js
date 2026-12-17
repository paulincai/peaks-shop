import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { getCurrentUser } from "lib/auth/server";
import connectDB from "lib/mongodb";
import { toClientProduct } from "lib/products/fields";
import { getStripe, getStripeCurrency } from "lib/stripe";
import {
  MINIMUM_PAYMENT_AMOUNT,
  calculateCartAmount,
  normalizeCartItems,
} from "lib/stripe/cart";
import Order from "models/Order.model";
import Product from "models/Product.model";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  const email = String(value || "").trim();

  if (email.length === 0 || email.length > 254) return "";

  return EMAIL_PATTERN.test(email) ? email : "";
}

// Collapses duplicate cart lines for the same product/color/size into one line
// with the summed quantity. The client cart already dedupes by that key, but the
// endpoint is directly reachable, and validating each duplicate independently
// would let the total requested quantity exceed stock.
function mergeCartLines(items) {
  const byKey = new Map();

  for (const item of items) {
    const key = `${item.id}::${item.color}::${item.size}`;
    const existing = byKey.get(key);

    if (existing) {
      existing.qty += item.qty;
    } else {
      byKey.set(key, { ...item });
    }
  }

  return [...byKey.values()];
}

// Resolves the client cart against the database: authoritative unit price
// (sale-aware, matching the storefront), color/size ownership, and per-size
// stock. Anything that fails here is collected so the client gets one 409 that
// names every bad line instead of failing on the first.
function resolveItems(items, productsById) {
  const failures = [];
  const resolved = [];

  for (const item of items) {
    const product = productsById.get(item.id);

    if (!product) {
      failures.push({ id: item.id, size: item.size, reason: "not_found" });
      continue;
    }

    const client = toClientProduct(product);
    const hasSale =
      client.salePrice !== null && client.salePrice < client.price;
    const unitPrice = hasSale ? client.salePrice : client.price;

    // The storefront sells one color per product; reject a line that claims a
    // different color than the product actually is.
    if (client.color && item.color && client.color !== item.color) {
      failures.push({ id: item.id, size: item.size, reason: "color_mismatch" });
      continue;
    }

    if (client.sizes.length > 0) {
      if (!item.size) {
        failures.push({ id: item.id, size: "", reason: "size_required" });
        continue;
      }

      const entry = client.sizes.find((s) => s.size === item.size);

      if (!entry) {
        failures.push({
          id: item.id,
          size: item.size,
          reason: "size_unavailable",
        });
        continue;
      }

      if (entry.stock < item.qty) {
        failures.push({
          id: item.id,
          size: item.size,
          reason: "insufficient_stock",
          available: entry.stock,
        });
        continue;
      }
    } else if (client.stock < item.qty) {
      // Legacy size-less product: fall back to the scalar total.
      failures.push({
        id: item.id,
        size: "",
        reason: "insufficient_stock",
        available: client.stock,
      });
      continue;
    }

    resolved.push({
      id: item.id,
      title: client.name || item.title,
      // Snapshot the pre-discount shelf price and owning shop so discounts and
      // shop attribution survive later product edits/deletes.
      listPrice: client.price,
      shopSlug: product.shopSlug || "",
      price: unitPrice,
      qty: item.qty,
      color: item.color || client.color || "",
      size: item.size || "",
    });
  }

  return { failures, resolved };
}

export async function POST(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const items = normalizeCartItems(body?.items);
  const checkoutEmail = normalizeEmail(body?.email);

  if (!items) {
    return NextResponse.json(
      { error: "The cart is empty or contains invalid items." },
      { status: 400 },
    );
  }

  // Merge duplicate product/color/size lines before validating so the summed
  // quantity is checked against stock exactly once.
  const lines = mergeCartLines(items);

  // Stock and prices are only trustworthy in the database; the client prices
  // are ignored beyond the shape validation above.
  let productsById;

  try {
    await connectDB();

    const ids = [...new Set(lines.map((item) => item.id))].filter((id) =>
      mongoose.isValidObjectId(id),
    );
    const products = await Product.find({ _id: { $in: ids } }).lean();

    productsById = new Map(products.map((doc) => [String(doc._id), doc]));
  } catch (error) {
    console.error("[checkout] Failed to load products for stock check:", error);

    return NextResponse.json(
      { error: "Unable to verify product availability. Please try again." },
      { status: 500 },
    );
  }

  const { failures, resolved } = resolveItems(lines, productsById);

  if (failures.length > 0) {
    return NextResponse.json(
      { error: "insufficient_stock", items: failures },
      { status: 409 },
    );
  }

  const amount = calculateCartAmount(resolved);

  if (amount < MINIMUM_PAYMENT_AMOUNT) {
    return NextResponse.json(
      { error: "The order total is below the minimum charge amount." },
      { status: 400 },
    );
  }

  const currency = getStripeCurrency();
  const user = await getCurrentUser().catch(() => null);
  const recipientEmail = checkoutEmail || user?.email || null;

  let stripe;

  try {
    stripe = getStripe();
  } catch (error) {
    console.error("[checkout] Stripe is not configured:", error);
    return NextResponse.json(
      { error: "Payment processing is not configured." },
      { status: 503 },
    );
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
      receipt_email: recipientEmail || undefined,
      description: `Checkout (${resolved.length} item${resolved.length > 1 ? "s" : ""})`,
      metadata: {
        userId: user?.sub || "",
        itemCount: String(resolved.length),
      },
    });

    // Best-effort persistence: a Mongo outage must not block a valid payment.
    // The resolved (server) prices, color and size are stored so the webhook
    // decrements exactly the variant that was paid for.
    try {
      await Order.updateOne(
        { paymentIntentId: paymentIntent.id },
        {
          $setOnInsert: {
            paymentIntentId: paymentIntent.id,
            status: "pending",
            currency,
            amount,
            items: resolved.map((item) => ({
              productId: item.id,
              title: item.title,
              shopSlug: item.shopSlug,
              listPrice: item.listPrice,
              price: item.price,
              qty: item.qty,
              color: item.color,
              size: item.size,
            })),
            customer: {
              sub: user?.sub || null,
              email: recipientEmail,
              name: user?.name || null,
            },
          },
        },
        { upsert: true },
      );
    } catch (error) {
      console.error("[checkout] Failed to persist pending order:", error);
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error("[checkout] Failed to create PaymentIntent:", error);

    return NextResponse.json(
      { error: "Unable to initialize payment. Please try again." },
      { status: 500 },
    );
  }
}
