import { NextResponse } from "next/server";

import { getCurrentAdmin } from "lib/auth/server";
import {
  createCategory,
  listCategories,
  normalizeCategoryInput,
} from "lib/categories";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// The whole /admin area is already platform-admin gated by middleware; the API
// re-checks here so the routes are safe to call directly.
export async function GET() {
  if (!(await getCurrentAdmin())) return json({ error: "forbidden" }, 403);

  return json({ categories: await listCategories() });
}

export async function POST(request) {
  if (!(await getCurrentAdmin())) return json({ error: "forbidden" }, 403);

  const body = await request.json().catch(() => null);
  const { fields, error } = normalizeCategoryInput(body, { requireName: true });

  if (error) return json({ error }, 400);

  try {
    const category = await createCategory(fields);

    return json({ category }, 201);
  } catch (createError) {
    console.error("[categories] Failed to create category:", createError);

    return json({ error: "create_failed" }, 500);
  }
}
