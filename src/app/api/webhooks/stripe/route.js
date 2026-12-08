import mongoose from "mongoose";
import { NextResponse } from "next/server";

import connectDB from "lib/mongodb";
import { getStripe } from "lib/stripe";
import Order from "models/Order.model";
import Product from "models/Product.model";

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

// Marks the order paid and discharges the purchased sizes exactly once. Stripe
// retries deliveries, so the status transition and the `stockDecremented` flag
// are claimed in the same atomic update: a redelivery finds the flag already set
// and leaves stock untouched. If the claim fails (no order yet, or already
// processed) we still reconcile the status without touching inventory.
async function markPaidAndDecrement(paymentIntentId) {
  if (!paymentIntentId) return;

  await connectDB();

  const order = await Order.findOneAndUpdate(
    { paymentIntentId, stockDecremented: { $ne: true } },
    {
      $set: {
        status: "paid",
        paidAt: new Date(),
        stockDecremented: true,
      },
    },
    { new: true },
  ).lean();

  if (!order) {
    await Order.updateOne(
      { paymentIntentId, status: { $ne: "paid" } },
      { $set: { status: "paid", paidAt: new Date() } },
    );
    return;
  }

  // Build every decrement up front and apply them in one round trip. Size lines
  // use $elemMatch so the positional `$` binds to the exact size that satisfied
  // the stock guard; size-less (legacy) lines decrement the scalar total instead
  // of being skipped.
  const ops = [];

  for (const item of order.items || []) {
    const qty = Number(item?.qty);

    if (!Number.isFinite(qty) || qty < 1) continue;

    if (!mongoose.isValidObjectId(item.productId)) {
      console.warn(
        `[stripe] Skipping stock decrement for invalid product id ${item.productId}`,
      );
      continue;
    }

    if (item.size) {
      ops.push({
        updateOne: {
          filter: {
            _id: item.productId,
            sizes: {
              $elemMatch: { size: item.size, stock: { $gte: qty } },
            },
          },
          update: { $inc: { "sizes.$.stock": -qty, stock: -qty } },
        },
      });
    } else {
      ops.push({
        updateOne: {
          filter: { _id: item.productId, stock: { $gte: qty } },
          update: { $inc: { stock: -qty } },
        },
      });
    }
  }

  if (ops.length === 0) return;

  try {
    const result = await Product.bulkWrite(ops, { ordered: false });
    const applied = result.modifiedCount ?? 0;

    // A lower applied count means at least one line lost the stock race between
    // intent creation and the webhook (an oversell): warn and keep the payment.
    if (applied !== ops.length) {
      console.warn(
        `[stripe] Oversell: applied ${applied}/${ops.length} stock decrements for ${paymentIntentId}`,
      );
    }
  } catch (error) {
    // Never fail the webhook after a real payment was captured.
    console.error(
      `[stripe] Failed to decrement stock for ${paymentIntentId}:`,
      error,
    );
  }
}

async function handleEvent(event) {
  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object;

      try {
        await markPaidAndDecrement(intent.id);
      } catch (error) {
        // Keep the existing best-effort contract: a Mongo hiccup must not 500
        // the webhook after a real payment was captured.
        console.error("[stripe] Failed to mark order paid / decrement:", error);
      }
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
