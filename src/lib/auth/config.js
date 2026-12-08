// Default to the minimal scopes; deployments that want the OIDC `name` claim for
// the dashboard greeting opt in with `TOURIEL_OIDC_SCOPES=openid email profile`
// once their IdP client is authorized for `profile`.
const DEFAULT_SCOPES = "openid email";
const EXAMPLE_AUTH_SECRET = "replace-with-at-least-32-random-characters";

function normalizeUrl(value) {
  return value.replace(/\/+$/, "");
}

export function getAppUrl() {
  const configured = process.env.APP_URL;

  if (!configured) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_URL is required in production");
    }

    return "http://localhost:3012";
  }

  const value = normalizeUrl(configured);
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("APP_URL must be a valid absolute URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("APP_URL must use http or https");
  }

  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("APP_URL must use https in production");
  }

  return value;
}

export function getOidcConfig() {
  const issuer = process.env.TOURIEL_OIDC_ISSUER;
  const clientId = process.env.TOURIEL_OIDC_CLIENT_ID;
  const clientSecret = process.env.TOURIEL_OIDC_CLIENT_SECRET || "";
  const sessionSecret = process.env.AUTH_SECRET;
  const missing = [];

  if (!issuer) missing.push("TOURIEL_OIDC_ISSUER");
  if (!clientId) missing.push("TOURIEL_OIDC_CLIENT_ID");
  if (!sessionSecret) missing.push("AUTH_SECRET");

  if (missing.length > 0) {
    throw new Error(
      `Missing required touriel-oidc environment variables: ${missing.join(", ")}`,
    );
  }

  if (sessionSecret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters long");
  }

  if (sessionSecret === EXAMPLE_AUTH_SECRET) {
    throw new Error("AUTH_SECRET must not use the example placeholder");
  }

  const normalizedIssuer = normalizeUrl(issuer);
  const appUrl = getAppUrl();
  const discoveryUrl =
    process.env.TOURIEL_OIDC_DISCOVERY_URL ||
    `${normalizedIssuer}/.well-known/openid-configuration`;

  return {
    issuer: normalizedIssuer,
    discoveryUrl,
    clientId,
    clientSecret,
    scopes: process.env.TOURIEL_OIDC_SCOPES || DEFAULT_SCOPES,
    redirectUri:
      process.env.TOURIEL_OIDC_REDIRECT_URI || `${appUrl}/api/auth/callback`,
    postLogoutRedirectUri:
      process.env.TOURIEL_OIDC_POST_LOGOUT_REDIRECT_URI || `${appUrl}/`,
    tokenAuthMethod:
      process.env.TOURIEL_OIDC_TOKEN_AUTH_METHOD ||
      (clientSecret ? "client_secret_post" : "none"),
    appUrl,
    sessionSecret,
  };
}

export function getCookieOptions(maxAge, path = "/") {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: getAppUrl().startsWith("https://"),
    path,
    maxAge,
  };
}

export function safeRedirectPath(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\u0000-\u001F\u007F\\]/.test(value)
  ) {
    return "/";
  }

  try {
    const appUrl = getAppUrl();
    const target = new URL(value, appUrl);
    const appOrigin = new URL(appUrl).origin;

    if (target.origin !== appOrigin) return "/";

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
