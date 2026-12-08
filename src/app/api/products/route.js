import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import { createShopProduct, listShopProducts } from "lib/products";
import { normalizeProductInput, toClientProduct } from "lib/products/fields";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(request) {
  const shopSlug = new URL(request.url).searchParams.get("shopSlug");
  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const products = await listShopProducts(shopSlug);

  return json({ products: products.map(toClientProduct) });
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

  const { fields, error } = normalizeProductInput(body);

  if (error) return json({ error }, 400);

  try {
    const product = await createShopProduct({
      shopSlug,
      ownerSub: auth.session.sub,
      fields,
    });

    return json({ product: toClientProduct(product) }, 201);
  } catch (createError) {
    console.error("[products] Failed to create product:", createError);

    return json({ error: "create_failed" }, 500);
  }
}
