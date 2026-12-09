import { NextResponse } from "next/server";

import { SESSION_COOKIE, unseal } from "./lib/auth/session";

function redirectToLogin(request) {
  const pathname = request.nextUrl.pathname;
  // Keep unauthenticated embed users inside the embedded login view.
  const loginPath =
    pathname === "/embed" || pathname.startsWith("/embed/")
      ? "/embed/login"
      : "/login";
  const loginUrl = new URL(loginPath, request.url);

  loginUrl.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return NextResponse.redirect(loginUrl);
}

export default async function proxy(request) {
  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = secret && token ? await unseal(token, secret) : null;

  if (!session || session.type !== "session" || !session.sub) {
    return redirectToLogin(request);
  }

  // The proxy only establishes that a session exists. Area authorization lives
  // in the server layouts and API routes, which re-resolve roles and shop
  // membership from MongoDB instead of trusting the cookie.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/vendor/:path*",
    "/shops/create",
    "/shops/create/:path*",
    "/profile/:path*",
    "/orders/:path*",
    "/address/:path*",
    "/payment-methods/:path*",
    "/support-tickets/:path*",
    "/wish-list/:path*",
    "/embed/profile/:path*",
    "/embed/orders/:path*",
    "/embed/address/:path*",
    "/embed/payment-methods/:path*",
    "/embed/support-tickets/:path*",
    "/embed/wish-list/:path*",
  ],
};
