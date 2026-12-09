import { NextResponse } from "next/server";

import { getCookieOptions } from "lib/auth/config";
import { SHOP_MEMBER_ROLES, USER_TYPES } from "lib/auth/roles";
import { getCurrentUser, getSession } from "lib/auth/server";
import {
  SESSION_COOKIE,
  createSession,
  remainingSessionMaxAge,
  seal,
} from "lib/auth/session";
import { createShop, toSessionShop } from "lib/shops";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

const FIELD_LIMITS = {
  name: 120,
  phone: 40,
  category: 80,
  description: 2000,
  address: 300,
  coverPicture: 500,
  profilePicture: 500,
};

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function badRequest(error) {
  return NextResponse.json({ error }, { status: 400, headers: NO_STORE });
}

export async function POST(request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { error: "unauthenticated" },
      { status: 401, headers: NO_STORE },
    );
  }

  // Resolve the live role: a session minted before a role change would
  // otherwise keep the old platform-admin/vendor classification.
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      { error: "unauthenticated" },
      { status: 401, headers: NO_STORE },
    );
  }

  const actor = {
    sub: currentUser.sub,
    email: currentUser.email,
    name: currentUser.name,
    userType: currentUser.userType,
  };

  const body = await request.json().catch(() => null);
  const name = clean(body?.name, FIELD_LIMITS.name);
  const category = clean(body?.category, FIELD_LIMITS.category);
  const phone = clean(body?.phone, FIELD_LIMITS.phone);
  const address = clean(body?.address, FIELD_LIMITS.address);

  // The wizard enforces these, but the route is the trust boundary: enforce the
  // same required set here so a direct POST cannot persist a partial shop.
  if (!name) return badRequest("shop_name_required");
  if (name.length < 2) return badRequest("shop_name_too_short");
  if (!category) return badRequest("category_required");
  if (!phone) return badRequest("phone_required");
  if (!address) return badRequest("address_required");

  try {
    const shop = await createShop({
      ownerSub: actor.sub,
      name,
      category,
      phone,
      address,
      description: clean(body?.description, FIELD_LIMITS.description),
      coverPicture: clean(body?.coverPicture, FIELD_LIMITS.coverPicture),
      profilePicture: clean(body?.profilePicture, FIELD_LIMITS.profilePicture),
    });

    const response = NextResponse.json(
      { shop: { id: shop.id, name: shop.name, slug: shop.slug } },
      { headers: NO_STORE },
    );

    // A customer who now owns a shop should immediately be able to open the
    // vendor dashboard, so promote the effective session role and point the
    // session at the shop they just created, without waiting for the next login.
    // Platform admins keep their role. The vendor layout re-checks membership
    // from the URL, so this session shop is only a convenience hint.
    if (
      actor.userType !== USER_TYPES.PLATFORM_ADMIN &&
      process.env.AUTH_SECRET
    ) {
      // Re-issue for the remaining lifetime of the current session instead of a
      // fresh SESSION_MAX_AGE, so creating a shop cannot extend the session past
      // the provider token expiry enforced at login.
      const sessionMaxAge = remainingSessionMaxAge(session.exp);
      const nextSession = createSession({
        sub: actor.sub,
        email: actor.email,
        name: actor.name,
        role: USER_TYPES.VENDOR_ADMIN,
        shop: toSessionShop(shop, SHOP_MEMBER_ROLES.OWNER),
      });

      response.cookies.set(
        SESSION_COOKIE,
        await seal(nextSession, process.env.AUTH_SECRET, sessionMaxAge),
        getCookieOptions(sessionMaxAge),
      );
    }

    return response;
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "slug_conflict" },
        { status: 409, headers: NO_STORE },
      );
    }

    console.error("[shops] Failed to create shop:", error);

    return NextResponse.json(
      { error: "create_failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
