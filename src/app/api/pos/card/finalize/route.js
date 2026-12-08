import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import {
  calculateSaleAmount,
  cancelSaleAndRestock,
  finalizeSale,
  getSaleByIntentId,
  loadSaleProducts,
  resolveSaleLines,
} from "lib/sales";
import {
  mergePosLines,
  normalizeSaleInput,
  toClientSale,
} from "lib/sales/fields";
import { getStripe } from "lib/stripe";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Finalizes a manual-capture card sale. Order is deliberate:
//   1. Idempotency check on the intent id (before any stock is touched).
//   2. Re-resolve the cart and verify the amount matches the authorized intent.
//   3. Strict stock discharge + Sale write.
//   4. Capture the payment, only after stock is secured.
// If stock fails, the uncaptured intent is canceled (no charge). If capture
// fails after the Sale is written, the Sale is canceled and stock rolled back.
export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  const shopSlug =
    typeof body.shopSlug === "string" ? body.shopSlug.trim() : "";
  const paymentIntentId =
    typeof body.paymentIntentId === "string" ? body.paymentIntentId.trim() : "";

  if (!shopSlug) return json({ error: "shop_required" }, 400);
  if (!paymentIntentId) return json({ error: "intent_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  try {
    // A repeated finalize must return the same Sale without decrementing again.
    // Checked before validating the cart so a retry still succeeds even if the
    // client no longer has the original items on hand. Scope the lookup to this
    // shop so a manager cannot read another shop's sale by intent id; a canceled
    // Sale (e.g. a restocked capture failure) is not a success and falls through.
    const existing = await getSaleByIntentId(paymentIntentId);

    if (
      existing &&
      existing.shopSlug === shopSlug &&
      existing.status !== "canceled"
    ) {
      return json({ sale: toClientSale(existing), duplicate: true });
    }

    const input = normalizeSaleInput(body, { requireMethod: false });

    if (input.error) return json({ error: input.error }, 400);

    let stripe;

    try {
      stripe = getStripe();
    } catch (error) {
      console.error("[pos] Stripe is not configured:", error);

      return json({ error: "stripe_unavailable" }, 503);
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (!intent) return json({ error: "not_found" }, 404);

    // Only the shop that created the intent may finalize it.
    if (intent.metadata?.shopSlug !== shopSlug) {
      return json({ error: "forbidden" }, 403);
    }

    if (intent.status === "canceled") {
      return json({ error: "payment_canceled" }, 409);
    }

    // requires_capture is the normal confirmed state; succeeded means the
    // payment was already captured outside this flow, so we still record the
    // sale and discharge stock but skip a second capture.
    if (intent.status !== "requires_capture" && intent.status !== "succeeded") {
      return json({ error: "payment_not_ready" }, 400);
    }

    const lines = mergePosLines(input.lines);
    const productsById = await loadSaleProducts(shopSlug, lines);
    const { failures, resolved } = resolveSaleLines(lines, productsById);

    if (failures.length > 0) {
      if (intent.status === "requires_capture") {
        await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
      }

      return json({ error: "insufficient_stock", items: failures }, 409);
    }

    const amount = calculateSaleAmount(resolved);

    if (amount !== intent.amount) {
      if (intent.status === "requires_capture") {
        await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
      }

      return json({ error: "amount_mismatch" }, 400);
    }

    const result = await finalizeSale({
      shopSlug,
      staffSub: auth.session.sub,
      staffName: auth.session.name || "",
      chargeMethod: "card",
      lines: resolved,
      customerEmail: input.customerEmail || intent.receipt_email || "",
      stripePaymentIntentId: paymentIntentId,
    });

    if (result.error) {
      if (intent.status === "requires_capture") {
        await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});
      }

      if (result.error === "insufficient_stock") {
        return json({ error: result.error, items: result.items }, 409);
      }

      if (result.error === "sale_canceled") {
        return json({ error: result.error }, 409);
      }

      return json({ error: result.error }, 400);
    }

    // A concurrent finalize already recorded the sale; it owns the capture.
    if (result.existing) {
      return json({ sale: toClientSale(result.sale), duplicate: true });
    }

    if (intent.status === "requires_capture") {
      try {
        await stripe.paymentIntents.capture(paymentIntentId);
      } catch (captureError) {
        console.error(
          "[pos] Capture failed after sale was recorded:",
          captureError,
        );

        await cancelSaleAndRestock(result.sale);
        await stripe.paymentIntents.cancel(paymentIntentId).catch(() => {});

        return json({ error: "capture_failed" }, 502);
      }
    }

    return json({ sale: toClientSale(result.sale) }, 201);
  } catch (error) {
    console.error("[pos] Failed to finalize card sale:", error);

    return json({ error: "finalize_failed" }, 500);
  }
}
