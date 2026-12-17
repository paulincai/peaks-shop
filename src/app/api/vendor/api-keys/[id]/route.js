import { NextResponse } from "next/server";

import { revokeShopApiKey } from "lib/api-keys";
import { authorizeShopManager } from "lib/products/authorize";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function DELETE(request, { params }) {
  const shopSlug = new URL(request.url).searchParams.get("shopSlug");

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const { id } = await params;
  const result = await revokeShopApiKey(shopSlug, id);

  if (result.error) return json({ error: result.error }, result.status || 400);

  return json({ apiKey: result.apiKey });
}
