import { NextResponse } from "next/server";

import connectDB from "lib/mongodb";
import { getStripe } from "lib/stripe";
import Order from "models/Order.model";

export const dynamic = "force-dynamic";

async function setOrderStatus(paymentIntentId, status, extra = {}) {
  if (!paymentIntentId) return;

  try {
    await connectDB();
    await Order.updateOne({ paymentIntentId }, { $set: { status, ...extra } });
  } catch (error) {
    console.error("[stripe] Failed to update order status:", error);
  }
}

async function handleEvent(event) {
  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object;
      await setOrderStatus(intent.id, "paid", { paidAt: new Date() });
      break;
    }
    case "payment_intent.payment_failed":
    case "payment_intent.canceled": {
      const intent = event.data.object;
      await setOrderStatus(
        intent.id,
        event.type.endsWith("canceled") ? "canceled" : "failed",
      );
      break;
    }
    default:
      break;
  }
}

export async function POST(request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secret is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature header." },
      { status: 400 },
    );
  }

  let stripe;

  try {
    stripe = getStripe();
  } catch (error) {
    console.error("[stripe] Stripe is not configured:", error);
    return NextResponse.json(
      { error: "Payment processing is not configured." },
      { status: 503 },
    );
  }

  // The raw body is required for signature verification, so read it as text.
  const payload = await request.text();

  let event;

  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    console.error(
      "[stripe] Webhook signature verification failed:",
      error.message,
    );
    return NextResponse.json(
      { error: `Webhook signature verification failed.` },
      { status: 400 },
    );
  }

  try {
    await handleEvent(event);
  } catch (error) {
    console.error("[stripe] Webhook handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed." },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true });
}
