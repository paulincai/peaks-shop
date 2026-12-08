import { cookies } from "next/headers";

import { getUserType, USER_TYPES } from "./roles";
import { SESSION_COOKIE, unseal } from "./session";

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

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  return {
    sub: session.sub,
    email: session.email || null,
    name: session.name || "",
    role: session.role || null,
    userType: getUserType(session),
    shop: session.shop || null,
  };
}

// Single platform-admin gate shared by the admin API routes, so the definition
// lives in one place instead of being re-derived per route.
export async function getCurrentAdmin() {
  const user = await getCurrentUser();

  if (!user || user.userType !== USER_TYPES.PLATFORM_ADMIN) return null;

  return user;
}
