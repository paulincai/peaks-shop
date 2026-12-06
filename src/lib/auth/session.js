import { EncryptJWT, jwtDecrypt } from "jose";

const encoder = new TextEncoder();
const keyCache = new Map();

export const SESSION_COOKIE = "touriel_session";
export const TRANSACTION_COOKIE = "touriel_oidc_transaction";
export const ID_TOKEN_COOKIE = "touriel_id_token";
export const SESSION_MAX_AGE = 60 * 60 * 8;
export const TRANSACTION_MAX_AGE = 60 * 10;

// Builds the session payload in one place so the login callback and the
// shop-creation route cannot drift as claims are added.
export function createSession({ sub, email, name, role, shop }) {
  return {
    type: "session",
    sub,
    email,
    name,
    role,
    ...(shop ? { shop } : {}),
  };
}

// Clamp a session to the remaining lifetime of the provider token, never below
// 60s and never above the fixed session ceiling. Shared by the callback (token
// exp) and the shop-creation route (current session exp).
export function remainingSessionMaxAge(exp, now = Math.floor(Date.now() / 1000)) {
  const remaining = exp ? Math.max(60, exp - now) : SESSION_MAX_AGE;

  return Math.min(SESSION_MAX_AGE, remaining);
}

async function getEncryptionKey(secret) {
  if (keyCache.has(secret)) return keyCache.get(secret);

  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  const key = new Uint8Array(digest);

  keyCache.set(secret, key);

  return key;
}

export async function seal(payload, secret, maxAge) {
  const key = await getEncryptionKey(secret);

  return new EncryptJWT(payload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .encrypt(key);
}

export async function unseal(token, secret) {
  if (!token) return null;

  try {
    const key = await getEncryptionKey(secret);
    const { payload } = await jwtDecrypt(token, key, {
      keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"],
    });

    return payload;
  } catch {
    return null;
  }
}
