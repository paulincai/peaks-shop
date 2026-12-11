import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import { listShopReviews } from "lib/product-reviews";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(request) {
  const shopSlug = new URL(request.url).searchParams.get("shopSlug");

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const data = await listShopReviews(shopSlug);

  return json(data);
}
