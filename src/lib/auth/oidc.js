import { base64url, createRemoteJWKSet, jwtVerify } from "jose";

import { getOidcConfig } from "./config";

const discoveryCache = new Map();
const jwksCache = new Map();

async function fetchDiscovery(config) {
  const response = await fetch(config.discoveryUrl, {
    headers: { accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`OIDC discovery request failed with ${response.status}`);
  }

  const document = await response.json();

  if (
    !document.authorization_endpoint ||
    !document.token_endpoint ||
    !document.jwks_uri
  ) {
    throw new Error(
      "OIDC discovery document is missing authorization, token, or JWKS endpoints",
    );
  }

  return document;
}

export async function getDiscovery() {
  const config = getOidcConfig();
  const cached = discoveryCache.get(config.discoveryUrl);

  if (cached) return cached;

  const pending = fetchDiscovery(config).catch((error) => {
    discoveryCache.delete(config.discoveryUrl);
    throw error;
  });

  discoveryCache.set(config.discoveryUrl, pending);

  return pending;
}

function getJwks(jwksUri) {
  if (!jwksCache.has(jwksUri)) {
    jwksCache.set(jwksUri, createRemoteJWKSet(new URL(jwksUri)));
  }

  return jwksCache.get(jwksUri);
}

function randomToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);

  return base64url.encode(bytes);
}

async function sha256(value) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );

  return new Uint8Array(digest);
}

export async function createAuthorizationRequest({ next = "/" } = {}) {
  const config = getOidcConfig();
  const discovery = await getDiscovery();
  const verifier = randomToken(48);
  const state = randomToken(24);
  const nonce = randomToken(24);
  const challenge = base64url.encode(await sha256(verifier));
  const url = new URL(discovery.authorization_endpoint);

  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", config.scopes);
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");

  return {
    url,
    transaction: { state, nonce, verifier, next },
  };
}

export async function exchangeCode({ code, verifier }) {
  const config = getOidcConfig();
  const discovery = await getDiscovery();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    code_verifier: verifier,
  });
  const headers = {
    accept: "application/json",
    "content-type": "application/x-www-form-urlencoded",
  };

  if (config.tokenAuthMethod === "client_secret_basic") {
    headers.authorization = `Basic ${Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64")}`;
  } else if (config.tokenAuthMethod === "client_secret_post") {
    body.set("client_secret", config.clientSecret);
  }

  const response = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });
  const tokens = await response.json().catch(() => ({}));

  if (!response.ok || !tokens.id_token) {
    throw new Error(
      tokens.error_description ||
        tokens.error ||
        `OIDC token exchange failed with ${response.status}`,
    );
  }

  return tokens;
}

export async function verifyIdToken(idToken, expectedNonce) {
  const config = getOidcConfig();
  const discovery = await getDiscovery();
  const issuer = discovery.issuer || config.issuer;
  const { payload } = await jwtVerify(idToken, getJwks(discovery.jwks_uri), {
    issuer,
    audience: config.clientId,
  });

  if (expectedNonce && payload.nonce !== expectedNonce) {
    throw new Error("OIDC nonce mismatch");
  }

  if (!payload.sub) {
    throw new Error("OIDC ID token is missing the sub claim");
  }

  return payload;
}

export async function fetchUserInfo(accessToken) {
  if (!accessToken) return {};

  try {
    const discovery = await getDiscovery();

    if (!discovery.userinfo_endpoint) return {};

    const response = await fetch(discovery.userinfo_endpoint, {
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) return {};

    return await response.json();
  } catch {
    return {};
  }
}

export async function buildLogoutUrl({ idTokenHint, postLogoutRedirectUri }) {
  const config = getOidcConfig();
  let endpoint = process.env.TOURIEL_OIDC_END_SESSION_ENDPOINT;

  // Discovery is the source of the end-session endpoint, but logout must never
  // silently skip the provider: if discovery is unreachable or advertises no
  // end_session_endpoint, fall back to the conventional <issuer>/logout path so
  // the provider session is still cleared.
  if (!endpoint) {
    try {
      const discovery = await getDiscovery();
      endpoint = discovery.end_session_endpoint;
    } catch (error) {
      console.warn(
        "[auth] OIDC discovery unavailable for logout; using issuer fallback:",
        error?.message || error,
      );
    }
  }

  endpoint = endpoint || `${config.issuer.replace(/\/+$/, "")}/logout`;

  const url = new URL(endpoint);
  url.searchParams.set("client_id", config.clientId);

  if (idTokenHint) url.searchParams.set("id_token_hint", idTokenHint);
  if (postLogoutRedirectUri) {
    url.searchParams.set("post_logout_redirect_uri", postLogoutRedirectUri);
  }

  return url;
}
