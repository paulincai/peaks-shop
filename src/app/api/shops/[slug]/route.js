import { NextResponse } from "next/server";

import { getSession } from "lib/auth/server";
import {
  canManageShop,
  getShopBySlug,
  resolveShopRole,
  updateShopSettings,
} from "lib/shops";
import { SHOP_EDITABLE_FIELDS, toClientShop } from "lib/shops/fields";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

const FIELD_LIMITS = {
  name: 120,
  phone: 40,
  category: 80,
  description: 2000,
  address: 300,
};

// Only the fields a vendor may edit from shop settings. Anything else in the
// body is ignored so this route cannot be used to rewrite ownership, members,
// or the slug.
const EDITABLE_FIELDS = SHOP_EDITABLE_FIELDS;

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function badRequest(error) {
  return NextResponse.json({ error }, { status: 400, headers: NO_STORE });
}

export async function PUT(request, { params }) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { error: "unauthenticated" },
      { status: 401, headers: NO_STORE },
    );
  }

  const { slug } = await params;
  const shop = await getShopBySlug(slug);

  if (!shop) {
    return NextResponse.json(
      { error: "not_found" },
      { status: 404, headers: NO_STORE },
    );
  }

  // Re-resolve membership against the DB rather than trusting the session's
  // cached shop/role, matching the vendor layout's authorization boundary.
  if (!canManageShop(resolveShopRole(shop, session.sub))) {
    return NextResponse.json(
      { error: "forbidden" },
      { status: 403, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return badRequest("invalid_request");
  }

  const fields = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) fields[key] = clean(body[key], FIELD_LIMITS[key]);
  }

  if (fields.name !== undefined && !fields.name) {
    return badRequest("shop_name_required");
  }
  if (fields.name !== undefined && fields.name.length < 2) {
    return badRequest("shop_name_too_short");
  }
  if (fields.category !== undefined && !fields.category) {
    return badRequest("category_required");
  }
  if (fields.phone !== undefined && !fields.phone) {
    return badRequest("phone_required");
  }
  if (fields.address !== undefined && !fields.address) {
    return badRequest("address_required");
  }

  try {
    const updated = await updateShopSettings(slug, fields);

    if (!updated) {
      return NextResponse.json(
        { error: "not_found" },
        { status: 404, headers: NO_STORE },
      );
    }

    return NextResponse.json(
      { shop: toClientShop(updated) },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("[shops] Failed to update shop settings:", error);

    return NextResponse.json(
      { error: "update_failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
