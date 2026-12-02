import { NextResponse } from "next/server";

import {
  getCookieOptions,
  getOidcConfig,
  safeRedirectPath,
} from "lib/auth/config";
import { createAuthorizationRequest } from "lib/auth/oidc";
import {
  TRANSACTION_COOKIE,
  TRANSACTION_MAX_AGE,
  seal,
} from "lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const config = getOidcConfig();
    const next = safeRedirectPath(
      new URL(request.url).searchParams.get("next"),
    );
    const { url, transaction } = await createAuthorizationRequest({ next });
    const response = NextResponse.redirect(url);

    response.cookies.set(
      TRANSACTION_COOKIE,
      await seal(
        { type: "oidc-transaction", ...transaction },
        config.sessionSecret,
        TRANSACTION_MAX_AGE,
      ),
      getCookieOptions(TRANSACTION_MAX_AGE),
    );

    return response;
  } catch (error) {
    console.error("[auth] Failed to start touriel-oidc login:", error);

    return NextResponse.json(
      { error: "touriel-oidc login is not configured correctly." },
      { status: 503 },
    );
  }
}
