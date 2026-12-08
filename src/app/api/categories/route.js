import { NextResponse } from "next/server";

import { createShopCategory, normalizeCategoryInput } from "lib/categories";
import { authorizeShopManager } from "lib/products/authorize";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Vendor category API. Every call is authorized against the shop carried in the
// body, matching the product API, so a vendor only ever mutates their own shop's
// categories (never the global catalog).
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

  const { fields, error } = normalizeCategoryInput(body, { requireName: true });

  if (error) return json({ error }, 400);

  try {
    const category = await createShopCategory({
      shopSlug,
      ownerSub: auth.session.sub,
      fields,
    });

    return json({ category }, 201);
  } catch (createError) {
    console.error("[categories] Failed to create shop category:", createError);

    return json({ error: "create_failed" }, 500);
  }
}
