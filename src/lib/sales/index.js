import mongoose from "mongoose";

import connectDB from "lib/mongodb";
import { toClientProduct } from "lib/products/fields";
import {
  applyStockDecrements,
  buildStockDecrements,
  rollbackStockDecrements,
} from "lib/products/stock";
import { getStripeCurrency } from "lib/stripe";
import { calculateCartAmount } from "lib/stripe/cart";
import Product from "models/Product.model";
import Sale from "models/Sale.model";

/**
 * Server-side POS sale logic: resolve the cart against the database, discharge
 * stock strictly, and persist the Sale. Kept out of the API routes so the cash
 * and card finalize paths share one implementation.
 *
 * This module is server-only (mongoose + models). Client components import the
 * dependency-free projection/validators from lib/sales/fields instead.
 */

export function calculateSaleAmount(lines) {
  return calculateCartAmount(lines);
}

// Loads only the products named by the cart, scoped to the shop so a POS session
// can never resolve or decrement another shop's inventory.
export async function loadSaleProducts(shopSlug, lines) {
  await connectDB();

  const ids = [
    ...new Set((lines || []).map((line) => String(line.productId))),
  ].filter((id) => mongoose.isValidObjectId(id));

  if (ids.length === 0) return new Map();

  const products = await Product.find({
    _id: { $in: ids },
    shopSlug,
  }).lean();

  return new Map(products.map((doc) => [String(doc._id), doc]));
}

// Re-resolves the client cart against the database: authoritative unit price
// (sale-aware, matching the storefront), color ownership, and per-size stock.
// Mirrors resolveItems in api/checkout/payment-intent so the failure codes the
// UI handles are the same. Returns every failure so the client can fix each bad
// line in one pass.
export function resolveSaleLines(lines, productsById) {
  const failures = [];
  const resolved = [];

  for (const line of lines || []) {
    const product = productsById.get(String(line.productId));

    if (!product) {
      failures.push({
        productId: line.productId,
        size: line.size || "",
        reason: "not_found",
      });
      continue;
    }

    const client = toClientProduct(product);
    const hasSale =
      client.salePrice !== null && client.salePrice < client.price;
    const unitPrice = hasSale ? client.salePrice : client.price;

    // Products carry one color; reject a line that claims a different one.
    if (client.color && line.color && client.color !== line.color) {
      failures.push({
        productId: line.productId,
        size: line.size || "",
        reason: "color_mismatch",
      });
      continue;
    }

    if (client.sizes.length > 0) {
      if (!line.size) {
        failures.push({
          productId: line.productId,
          size: "",
          reason: "size_required",
        });
        continue;
      }

      const entry = client.sizes.find((size) => size.size === line.size);

      if (!entry) {
        failures.push({
          productId: line.productId,
          size: line.size,
          reason: "size_unavailable",
        });
        continue;
      }

      if (entry.stock < line.qty) {
        failures.push({
          productId: line.productId,
          size: line.size,
          reason: "insufficient_stock",
          available: entry.stock,
        });
        continue;
      }
    } else if (client.stock < line.qty) {
      // Legacy size-less product: fall back to the scalar total.
      failures.push({
        productId: line.productId,
        size: "",
        reason: "insufficient_stock",
        available: client.stock,
      });
      continue;
    }

    resolved.push({
      productId: String(line.productId),
      title: client.name,
      sku: client.slug,
      // Pre-discount shelf price snapshot for discount reporting.
      listPrice: client.price,
      price: unitPrice,
      qty: line.qty,
      color: line.color || client.color || "",
      size: line.size || "",
    });
  }

  return { failures, resolved };
}

export async function getSaleByIntentId(paymentIntentId) {
  if (!paymentIntentId) return null;

  await connectDB();

  return Sale.findOne({ stripePaymentIntentId: paymentIntentId }).lean();
}

// Strictly discharges stock and writes the Sale. `lines` are already-resolved
// lines (authoritative price) from resolveSaleLines.
//
// Idempotent for card sales: an existing Sale for the PaymentIntent is returned
// before any stock is touched, so a repeated finalize cannot double-decrement.
export async function finalizeSale({
  shopSlug,
  staffSub,
  staffName,
  chargeMethod,
  lines,
  customerEmail,
  note,
  stripePaymentIntentId,
}) {
  if (!Array.isArray(lines) || lines.length === 0) {
    return { error: "invalid_items" };
  }

  await connectDB();

  const isGiveaway = chargeMethod === "giveaway";

  if (stripePaymentIntentId) {
    const existing = await Sale.findOne({ stripePaymentIntentId }).lean();

    if (existing) {
      // A canceled Sale was already restocked; it must not be reported as a
      // successful (idempotent) finalize on a retry.
      if (existing.status === "canceled") return { error: "sale_canceled" };

      return { sale: existing, existing: true };
    }
  }

  const stock = await applyStockDecrements(lines);

  if (!stock.ok) {
    return { error: "insufficient_stock", items: [stock.failed] };
  }

  // A giveaway removes stock but collects no money: force the total to zero
  // rather than trusting any catalog price, and record it outside the paid
  // revenue reports.
  const amount = isGiveaway ? 0 : calculateSaleAmount(lines);

  try {
    const sale = await Sale.create({
      shopSlug,
      staffSub: staffSub || "",
      staffName: staffName || "",
      status: isGiveaway ? "recorded" : "paid",
      channel: isGiveaway ? "giveaway" : "pos",
      chargeMethod,
      currency: getStripeCurrency(),
      amount,
      subtotal: amount,
      items: lines.map((line) => ({
        productId: line.productId,
        title: line.title,
        sku: line.sku || "",
        listPrice:
          line.listPrice === undefined || line.listPrice === null
            ? null
            : Number(line.listPrice) || 0,
        unitPrice: Number(line.price) || 0,
        qty: line.qty,
        color: line.color || "",
        size: line.size || "",
      })),
      customerEmail: customerEmail || "",
      note: note || "",
      stripePaymentIntentId: stripePaymentIntentId || null,
      stockDecremented: true,
      createdBySub: staffSub || "",
      finalizedAt: new Date(),
    });

    return { sale };
  } catch (error) {
    // The Sale was not persisted, so return the stock we just took.
    await rollbackStockDecrements(stock.decrements);

    // A concurrent finalize for the same intent won the unique index; return
    // its Sale instead of failing, so the caller sees success exactly once.
    if (error?.code === 11000 && stripePaymentIntentId) {
      const existing = await Sale.findOne({ stripePaymentIntentId }).lean();

      if (existing) {
        if (existing.status === "canceled") return { error: "sale_canceled" };

        return { sale: existing, existing: true };
      }
    }

    throw error;
  }
}

// Rolls a written Sale back: returns its stock and marks it canceled. Used when
// the card capture fails after the Sale was created (stock is secured before
// capture, so the real charge never happened).
export async function cancelSaleAndRestock(sale) {
  if (!sale?._id) return;

  await connectDB();

  if (sale.stockDecremented) {
    const decrements = buildStockDecrements(
      (sale.items || []).map((item) => ({
        productId: item.productId,
        size: item.size,
        qty: item.qty,
      })),
    );

    await rollbackStockDecrements(decrements);
  }

  await Sale.updateOne(
    { _id: sale._id },
    { $set: { status: "canceled", stockDecremented: false } },
  );
}

// Newest-first, bounded list for the read-only sales history page.
export async function listShopSales(shopSlug, limit = 200) {
  if (!shopSlug) return [];

  await connectDB();

  return Sale.find({ shopSlug })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select(
      "shopSlug staffName status channel chargeMethod currency amount subtotal items customerEmail note createdAt finalizedAt",
    )
    .lean();
}
