import { NextResponse } from "next/server";

import { SESSION_COOKIE, unseal } from "./lib/auth/session";

function parseList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return [value];

  return [];
}

function hasAccess(session, allowed) {
  if (allowed.length === 0) return true;

  const granted = new Set([
    ...toList(session.roles),
    ...toList(session.permissions),
  ]);

  return allowed.some((value) => granted.has(value));
}

function matchesPath(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectToLogin(request) {
  const loginUrl = new URL("/login", request.url);

  loginUrl.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return NextResponse.redirect(loginUrl);
}

const adminRoles = parseList(process.env.TOURIEL_OIDC_ADMIN_ROLES || "admin");
const vendorRoles = parseList(
  process.env.TOURIEL_OIDC_VENDOR_ROLES || "vendor,shop_owner,seller",
);

export default async function proxy(request) {
  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = secret && token ? await unseal(token, secret) : null;

  if (!session || session.type !== "session" || !session.sub) {
    return redirectToLogin(request);
  }

  if (
    matchesPath(request.nextUrl.pathname, "/admin") &&
    !hasAccess(session, adminRoles)
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  if (
    matchesPath(request.nextUrl.pathname, "/vendor") &&
    !hasAccess(session, vendorRoles)
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/vendor/:path*",
    "/profile/:path*",
    "/orders/:path*",
    "/address/:path*",
    "/payment-methods/:path*",
    "/support-tickets/:path*",
    "/wish-list/:path*",
  ],
};
