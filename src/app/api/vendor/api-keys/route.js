import { NextResponse } from "next/server";

import {
  createShopApiKey,
  listShopApiKeys,
} from "lib/api-keys";
import { authorizeShopManager } from "lib/products/authorize";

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

  const apiKeys = await listShopApiKeys(shopSlug);

  return json({ apiKeys });
}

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

  const result = await createShopApiKey({
    shopSlug,
    name: body.name,
    scopes: body.scopes,
    expiresAt: body.expiresAt,
    createdBy: {
      sub: auth.session.sub,
      name: auth.session.name || auth.shop.name || "",
    },
  });

  if (result.error) return json({ error: result.error }, 400);

  return json({ apiKey: result.apiKey, key: result.key }, 201);
}
