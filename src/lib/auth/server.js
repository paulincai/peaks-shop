import { cookies } from "next/headers";
import { cache } from "react";

import { getUserType, USER_TYPES } from "./roles";
import { SESSION_COOKIE, unseal } from "./session";
import { getUserBySub } from "./users";
import { getVendorMembership, toSessionShop } from "lib/shops";

export async function getSession() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await unseal(token, secret);

  if (!payload || payload.type !== "session" || !payload.sub) return null;

  return payload;
}

// The cookie proves identity, but it is not the source of truth for
// authorization: roles and shop membership can change while a session is live.
// Resolve both from MongoDB on each request and cache the result per request.
async function resolveCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const dbUser = await getUserBySub(session.sub, {
    role: 1,
    name: 1,
    avatar: 1,
  });

  if (!dbUser) return null;

  const role = dbUser.role || USER_TYPES.CUSTOMER;
  let userType = getUserType({ role });
  let shop = null;

  if (userType !== USER_TYPES.PLATFORM_ADMIN) {
    const membership = await getVendorMembership(session.sub);

    if (membership) {
      userType = USER_TYPES.VENDOR_ADMIN;
      shop = toSessionShop(membership.shop, membership.role);
    }
  }

  return {
    sub: session.sub,
    email: session.email || null,
    // The cookie name comes from the identity provider at login and can be
    // empty or stale after a profile edit; the `users` document is the
    // canonical, editable display name, so prefer it and fall back to the
    // session value.
    name: dbUser.name || session.name || "",
    avatar: dbUser.avatar || "",
    role,
    userType,
    shop,
  };
}

export const getCurrentUser = cache(resolveCurrentUser);

// Single platform-admin gate shared by the admin API routes, so the definition
// lives in one place instead of being re-derived per route.
export async function getCurrentAdmin() {
  const user = await getCurrentUser();

  if (!user || user.userType !== USER_TYPES.PLATFORM_ADMIN) return null;

  return user;
}
