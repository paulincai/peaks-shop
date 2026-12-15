import { NextResponse } from "next/server";

import { authorizePosShop } from "lib/pos/authorize";
import { finalizeSale, loadSaleProducts, resolveSaleLines } from "lib/sales";
import {
  mergePosLines,
  normalizeSaleInput,
  toClientSale,
} from "lib/sales/fields";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Records a cash, "other", or giveaway entry: resolves the cart against the
// shop's catalogue, strictly discharges stock, and writes the Sale. A giveaway
// is forced to a zero amount by finalizeSale and requires a note explaining it.
// Card sales are rejected here and must go through the manual-capture
// intent/finalize flow so the charge and the stock discharge stay in lockstep.
export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  const shopSlug =
    typeof body.shopSlug === "string" ? body.shopSlug.trim() : "";

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizePosShop(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const input = normalizeSaleInput(body);

  if (input.error) return json({ error: input.error }, 400);

  if (input.chargeMethod === "card") {
    return json({ error: "invalid_method" }, 400);
  }

  try {
    const lines = mergePosLines(input.lines);
    const productsById = await loadSaleProducts(shopSlug, lines);
    const { failures, resolved } = resolveSaleLines(lines, productsById);

    if (failures.length > 0) {
      return json({ error: "insufficient_stock", items: failures }, 409);
    }

    const result = await finalizeSale({
      shopSlug,
      staffSub: auth.session.sub,
      staffName: auth.session.name || "",
      chargeMethod: input.chargeMethod,
      lines: resolved,
      customerEmail: input.customerEmail,
      note: input.note,
    });

    if (result.error) {
      if (result.error === "insufficient_stock") {
        return json({ error: result.error, items: result.items }, 409);
      }

      return json({ error: result.error }, 400);
    }

    return json({ sale: toClientSale(result.sale) }, 201);
  } catch (error) {
    console.error("[pos] Failed to record sale:", error);

    return json({ error: "sale_failed" }, 500);
  }
}
