import { NextResponse } from "next/server";

import { getOidcConfig } from "lib/auth/config";
import { buildLogoutUrl } from "lib/auth/oidc";
import { ID_TOKEN_COOKIE, SESSION_COOKIE, unseal } from "lib/auth/session";

export const dynamic = "force-dynamic";

const ID_TOKEN_PATH = "/api/auth/logout";

export async function GET(request) {
  let target = new URL("/login", request.url);
  let idToken;

  try {
    const config = getOidcConfig();
    const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
    const idTokenToken = request.cookies.get(ID_TOKEN_COOKIE)?.value;
    const idTokenPayload = idTokenToken
      ? await unseal(idTokenToken, config.sessionSecret)
      : null;

    idToken = idTokenPayload?.idToken;

    const logoutUrl = await buildLogoutUrl({
      idTokenHint: idToken,
      postLogoutRedirectUri: config.postLogoutRedirectUri,
    });

    target = logoutUrl || new URL(config.postLogoutRedirectUri);
  } catch (error) {
    console.error("[auth] touriel-oidc logout failed:", error);
  }

  const response = NextResponse.redirect(target);

  response.cookies.delete(SESSION_COOKIE);
  response.cookies.set(ID_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.APP_URL || "").startsWith("https://"),
    path: ID_TOKEN_PATH,
    maxAge: 0,
  });

  return response;
}
