import { NextResponse } from "next/server";

import { authorizeShopManager } from "lib/products/authorize";
import {
  deleteShopProduct,
  findProductById,
  updateShopProduct,
} from "lib/products";
import {
  normalizeProductPatchInput,
  toClientProduct,
} from "lib/products/fields";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Resolves the product and authorizes the caller against the product's own shop
// rather than a shop the client supplies, so a caller cannot edit or delete a
// product that belongs to a shop they do not manage.
async function resolveAuthorizedProduct(id) {
  const existing = await findProductById(id);

  if (!existing) return { error: "not_found", status: 404 };

  const auth = await authorizeShopManager(existing.shopSlug);

  if (auth.error) return auth;

  return { existing, shopSlug: existing.shopSlug };
}

export async function GET(_request, { params }) {
  const { id } = await params;
  const result = await resolveAuthorizedProduct(id);

  if (result.error) return json({ error: result.error }, result.status);

  return json({ product: toClientProduct(result.existing) });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const result = await resolveAuthorizedProduct(id);

  if (result.error) return json({ error: result.error }, result.status);

  const body = await request.json().catch(() => null);
  const { fields, error } = normalizeProductPatchInput(body);

  if (error) return json({ error }, 400);

  try {
    const product = await updateShopProduct(result.shopSlug, id, fields);

    if (!product) return json({ error: "not_found" }, 404);

    return json({ product: toClientProduct(product) });
  } catch (updateError) {
    console.error("[products] Failed to update product:", updateError);

    return json({ error: "update_failed" }, 500);
  }
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  const result = await resolveAuthorizedProduct(id);

  if (result.error) return json({ error: result.error }, result.status);

  try {
    const product = await deleteShopProduct(result.shopSlug, id);

    if (!product) return json({ error: "not_found" }, 404);

    return json({ ok: true });
  } catch (deleteError) {
    console.error("[products] Failed to delete product:", deleteError);

    return json({ error: "delete_failed" }, 500);
  }
}
