import { NextResponse } from "next/server";

import { getCurrentUser } from "lib/auth/server";
import connectDB from "lib/mongodb";
import { getStripe, getStripeCurrency } from "lib/stripe";
import { calculateCartAmount, normalizeCartItems } from "lib/stripe/cart";
import Order from "models/Order.model";

export const dynamic = "force-dynamic";

// Stripe enforces a per-currency minimum (US$0.50 for usd) on PaymentIntents.
const MINIMUM_AMOUNT = 50;

export async function POST(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const items = normalizeCartItems(body?.items);

  if (!items) {
    return NextResponse.json(
      { error: "The cart is empty or contains invalid items." },
      { status: 400 },
    );
  }

  const amount = calculateCartAmount(items);

  if (amount < MINIMUM_AMOUNT) {
    return NextResponse.json(
      { error: "The order total is below the minimum charge amount." },
      { status: 400 },
    );
  }

  const currency = getStripeCurrency();
  const user = await getCurrentUser().catch(() => null);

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
      receipt_email: user?.email || undefined,
      description: `Checkout (${items.length} item${items.length > 1 ? "s" : ""})`,
      metadata: {
        userId: user?.sub || "",
        itemCount: String(items.length),
      },
    });

    // Best-effort persistence: a Mongo outage must not block a valid payment.
    try {
      await connectDB();
      await Order.updateOne(
        { paymentIntentId: paymentIntent.id },
        {
          $setOnInsert: {
            paymentIntentId: paymentIntent.id,
            status: "pending",
            currency,
            amount,
            items: items.map((item) => ({
              productId: item.id,
              title: item.title,
              price: item.price,
              qty: item.qty,
            })),
            customer: {
              sub: user?.sub || null,
              email: user?.email || null,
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
