import { NextResponse } from "next/server";

import {
  getCookieOptions,
  getOidcConfig,
  safeRedirectPath,
} from "lib/auth/config";
import { exchangeCode, fetchUserInfo, verifyIdToken } from "lib/auth/oidc";
import { LOGOUT_PATH } from "lib/auth/paths";
import { USER_TYPES } from "lib/auth/roles";
import { provisionUser } from "lib/auth/users";
import {
  ID_TOKEN_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  TRANSACTION_COOKIE,
  seal,
  unseal,
} from "lib/auth/session";

export const dynamic = "force-dynamic";

function providerDetailsEnabled() {
  return process.env.NODE_ENV !== "production";
}

function loginErrorUrl(appUrl, reason, description) {
  const url = new URL("/login", appUrl);
  url.searchParams.set("error", reason);

  if (providerDetailsEnabled() && description) {
    url.searchParams.set("error_description", description);
  }

  return url;
}

function sessionClaims(idTokenClaims, userInfo) {
  const idTokenName =
    idTokenClaims.name ||
    [idTokenClaims.given_name, idTokenClaims.family_name]
      .filter(Boolean)
      .join(" ");
  const userInfoName =
    userInfo.name ||
    [userInfo.given_name, userInfo.family_name].filter(Boolean).join(" ");

  return {
    type: "session",
    sub: idTokenClaims.sub,
    email: idTokenClaims.email || userInfo.email,
    name: idTokenName || userInfoName || idTokenClaims.preferred_username || "",
  };
}

export async function GET(request) {
  let config;

  try {
    config = getOidcConfig();
  } catch (error) {
    console.error("[auth] touriel-oidc callback is not configured:", error);

    return NextResponse.json(
      { error: "touriel-oidc login is not configured correctly." },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const oidcError = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const transactionToken = request.cookies.get(TRANSACTION_COOKIE)?.value;
  const fail = (reason, description) => {
    const response = NextResponse.redirect(
      loginErrorUrl(config.appUrl, reason, description),
    );

    response.cookies.delete(TRANSACTION_COOKIE);

    return response;
  };

  if (oidcError) {
    const description = url.searchParams.get("error_description");
    console.error(
      "[auth] touriel-oidc returned an error:",
      oidcError,
      description,
    );

    return fail(
      "provider_error",
      description ? `${oidcError}: ${description}` : oidcError,
    );
  }

  if (!code || !state || !transactionToken) return fail("invalid_callback");

  try {
    const transaction = await unseal(transactionToken, config.sessionSecret);

    if (
      !transaction ||
      transaction.type !== "oidc-transaction" ||
      transaction.state !== state
    ) {
      return fail("invalid_state");
    }

    const tokens = await exchangeCode({
      code,
      verifier: transaction.verifier,
    });
    const idTokenClaims = await verifyIdToken(
      tokens.id_token,
      transaction.nonce,
    );
    const userInfo = await fetchUserInfo(tokens.access_token);
    const boundUserInfo =
      userInfo.sub && userInfo.sub === idTokenClaims.sub ? userInfo : {};
    const claims = sessionClaims(idTokenClaims, boundUserInfo);
    let role = USER_TYPES.CUSTOMER;

    try {
      const user = await provisionUser({
        sub: claims.sub,
        email: claims.email,
        name: claims.name,
      });

      role = user?.role || USER_TYPES.CUSTOMER;
    } catch (error) {
      console.error(
        "[auth] failed to provision user; defaulting to customer:",
        error,
      );
    }

    const session = { ...claims, role };
    const requestedArea = transaction.next.startsWith("/admin")
      ? USER_TYPES.PLATFORM_ADMIN
      : transaction.next.startsWith("/vendor")
        ? USER_TYPES.VENDOR_ADMIN
        : null;

    if (requestedArea && role !== requestedArea) {
      console.warn(
        `[auth] user role "${role}" requested ${transaction.next}; access will be denied.`,
      );
    }
    const tokenLifetime = idTokenClaims.exp
      ? idTokenClaims.exp - Math.floor(Date.now() / 1000)
      : SESSION_MAX_AGE;
    const sessionMaxAge = Math.max(
      60,
      Math.min(SESSION_MAX_AGE, tokenLifetime),
    );
    const response = NextResponse.redirect(
      new URL(safeRedirectPath(transaction.next), config.appUrl),
    );

    response.cookies.delete(TRANSACTION_COOKIE);
    response.cookies.set(
      SESSION_COOKIE,
      await seal(session, config.sessionSecret, sessionMaxAge),
      getCookieOptions(sessionMaxAge),
    );
    response.cookies.set(
      ID_TOKEN_COOKIE,
      await seal(
        { idToken: tokens.id_token },
        config.sessionSecret,
        sessionMaxAge,
      ),
      getCookieOptions(sessionMaxAge, LOGOUT_PATH),
    );

    return response;
  } catch (error) {
    console.error("[auth] touriel-oidc callback failed:", error);

    return fail("callback_failed", error?.message || String(error));
  }
}
