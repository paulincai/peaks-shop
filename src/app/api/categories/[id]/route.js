import { NextResponse } from "next/server";

import {
  deleteShopCategory,
  findCategoryById,
  normalizeCategoryInput,
  updateShopCategory,
} from "lib/categories";
import { authorizeShopManager } from "lib/products/authorize";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Resolves the category and authorizes the caller against the category's own
// shop rather than a shop the client supplies, so a caller cannot edit or delete
// a category that belongs to a shop they do not manage. Global (shop-less)
// categories are never editable through the vendor API.
async function resolveAuthorizedCategory(id) {
  const existing = await findCategoryById(id);

  if (!existing) return { error: "not_found", status: 404 };

  if (!existing.shopSlug) return { error: "forbidden", status: 403 };

  const auth = await authorizeShopManager(existing.shopSlug);

  if (auth.error) return auth;

  return { shopSlug: existing.shopSlug };
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const result = await resolveAuthorizedCategory(id);

  if (result.error) return json({ error: result.error }, result.status);

  const body = await request.json().catch(() => null);
  const { fields, error } = normalizeCategoryInput(body);

  if (error) return json({ error }, 400);

  try {
    const category = await updateShopCategory(result.shopSlug, id, fields);

    if (!category) return json({ error: "not_found" }, 404);

    return json({ category });
  } catch (updateError) {
    console.error("[categories] Failed to update shop category:", updateError);

    return json({ error: "update_failed" }, 500);
  }
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  const result = await resolveAuthorizedCategory(id);

  if (result.error) return json({ error: result.error }, result.status);

  try {
    const category = await deleteShopCategory(result.shopSlug, id);

    if (!category) return json({ error: "not_found" }, 404);

    return json({ ok: true });
  } catch (deleteError) {
    console.error("[categories] Failed to delete shop category:", deleteError);

    return json({ error: "delete_failed" }, 500);
  }
}
