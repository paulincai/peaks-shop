import { cookies } from "next/headers";

import { getCookieOptions } from "lib/auth/config";
import { seal, unseal } from "lib/auth/session";

export const POS_UNLOCK_MAX_AGE = 60 * 60 * 12;

const POS_UNLOCK_COOKIE_PREFIX = "peaks_pos_unlock_";
const POS_UNLOCK_TYPE = "pos_unlock";

export function posUnlockCookieName(shopSlug) {
  return `${POS_UNLOCK_COOKIE_PREFIX}${shopSlug}`;
}

function getAuthSecret() {
  return process.env.AUTH_SECRET || null;
}

export async function createPosUnlockToken(shopSlug, version) {
  const secret = getAuthSecret();

  if (!secret) throw new Error("AUTH_SECRET is required for the POS lock");

  return seal(
    {
      type: POS_UNLOCK_TYPE,
      shopSlug,
      version: Number(version) || 0,
    },
    secret,
    POS_UNLOCK_MAX_AGE,
  );
}

export async function isPosUnlocked(shopSlug, version) {
  const secret = getAuthSecret();

  if (!secret || !shopSlug) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(posUnlockCookieName(shopSlug))?.value;

  if (!token) return false;

  const payload = await unseal(token, secret);

  return Boolean(
    payload &&
    payload.type === POS_UNLOCK_TYPE &&
    payload.shopSlug === shopSlug &&
    Number(payload.version) === (Number(version) || 0),
  );
}

export function getPosUnlockCookieOptions() {
  return getCookieOptions(POS_UNLOCK_MAX_AGE);
}
