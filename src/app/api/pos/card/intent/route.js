import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import {
  calculateSaleAmount,
  loadSaleProducts,
  resolveSaleLines,
} from "lib/sales";
import { mergePosLines, normalizeSaleInput } from "lib/sales/fields";
import { getStripe, getStripeCurrency } from "lib/stripe";
import { MINIMUM_PAYMENT_AMOUNT } from "lib/stripe/cart";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Creates a manual-capture PaymentIntent for a POS card sale. The cart is
// resolved against the database first so the amount is authoritative and a
// clearly out-of-stock line fails before the customer is asked for a card.
// Capture happens later, in /api/pos/card/finalize, after stock is secured.
export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  const shopSlug =
    typeof body.shopSlug === "string" ? body.shopSlug.trim() : "";

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const input = normalizeSaleInput(body, { requireMethod: false });

  if (input.error) return json({ error: input.error }, 400);

  try {
    const lines = mergePosLines(input.lines);
    const productsById = await loadSaleProducts(shopSlug, lines);
    const { failures, resolved } = resolveSaleLines(lines, productsById);

    if (failures.length > 0) {
      return json({ error: "insufficient_stock", items: failures }, 409);
    }

    const amount = calculateSaleAmount(resolved);

    if (amount < MINIMUM_PAYMENT_AMOUNT) {
      return json({ error: "below_minimum" }, 400);
    }

    let stripe;

    try {
      stripe = getStripe();
    } catch (error) {
      console.error("[pos] Stripe is not configured:", error);

      return json({ error: "stripe_unavailable" }, 503);
    }

    const currency = getStripeCurrency();

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      // Manual capture: authorize now, capture only after stock is secured.
      capture_method: "manual",
      automatic_payment_methods: { enabled: true },
      receipt_email: input.customerEmail || undefined,
      description: `POS sale (${resolved.length} item${resolved.length > 1 ? "s" : ""})`,
      metadata: {
        shopSlug,
        staffSub: auth.session.sub,
        channel: "pos",
      },
    });

    return json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount,
      currency,
    });
  } catch (error) {
    console.error("[pos] Failed to create card payment intent:", error);

    return json({ error: "intent_failed" }, 500);
  }
}
