import { NextResponse } from "next/server";

import { getCurrentAdmin } from "lib/auth/server";
import {
  deleteCategory,
  getCategory,
  normalizeCategoryInput,
  updateCategory,
} from "lib/categories";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(_request, { params }) {
  if (!(await getCurrentAdmin())) return json({ error: "forbidden" }, 403);

  const { id } = await params;
  const category = await getCategory(id);

  if (!category) return json({ error: "not_found" }, 404);

  return json({ category });
}

export async function PUT(request, { params }) {
  if (!(await getCurrentAdmin())) return json({ error: "forbidden" }, 403);

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const { fields, error } = normalizeCategoryInput(body);

  if (error) return json({ error }, 400);

  try {
    const category = await updateCategory(id, fields);

    if (!category) return json({ error: "not_found" }, 404);

    return json({ category });
  } catch (updateError) {
    console.error("[categories] Failed to update category:", updateError);

    return json({ error: "update_failed" }, 500);
  }
}

export async function DELETE(_request, { params }) {
  if (!(await getCurrentAdmin())) return json({ error: "forbidden" }, 403);

  const { id } = await params;

  try {
    const category = await deleteCategory(id);

    if (!category) return json({ error: "not_found" }, 404);

    return json({ ok: true });
  } catch (deleteError) {
    console.error("[categories] Failed to delete category:", deleteError);

    return json({ error: "delete_failed" }, 500);
  }
}
