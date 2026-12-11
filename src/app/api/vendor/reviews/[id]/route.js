import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import { updateShopReview } from "lib/product-reviews";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Vendor moderation: publish/hide a review and attach or clear the shop reply.
// The review is matched by both its id and the authorized shop slug, so a vendor
// cannot edit another shop's reviews by guessing an id.
export async function PATCH(request, { params }) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  const shopSlug =
    typeof body.shopSlug === "string" ? body.shopSlug.trim() : "";

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const { id } = await params;

  try {
    const result = await updateShopReview({
      id,
      shopSlug,
      status: body.status,
      reply: body.reply,
      byName: auth.session.name || auth.shop.name,
    });

    if (result.error) {
      return json({ error: result.error }, result.status || 400);
    }

    return json(result);
  } catch (error) {
    console.error("[vendor-reviews] Failed to update review:", error);

    return json({ error: "update_failed" }, 500);
  }
}
