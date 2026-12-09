import { NextResponse } from "next/server";

import {
  createPosUnlockToken,
  getPosUnlockCookieOptions,
  posUnlockCookieName,
} from "lib/pos/lock";
import { verifyPosPin } from "lib/pos/pin";
import {
  clearUnlockAttempts,
  getUnlockLock,
  recordFailedUnlock,
} from "lib/pos/throttle";
import { authorizeShopManager } from "lib/products/authorize";
import { getPosLockState } from "lib/store-settings";
import { isValidPosPin } from "lib/store-settings/shared";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function rateLimited(retryAfterMs) {
  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  const response = json(
    { error: "rate_limited", retryAfterSeconds: seconds },
    429,
  );

  response.headers.set("Retry-After", String(seconds));
  return response;
}

export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  const shopSlug =
    typeof body.shopSlug === "string" ? body.shopSlug.trim() : "";

  if (!shopSlug) return json({ error: "shop_required" }, 400);

  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return json({ error: auth.error }, auth.status);

  // Throttle per shop and signed-in user: the threat model is a shared manager
  // device/session, and the PIN space is only 10,000.
  const attemptKey = `${shopSlug}:${
    auth.session?.sub || auth.session?.email || "unknown"
  }`;

  const pin = typeof body.pin === "string" ? body.pin.trim() : "";

  if (!isValidPosPin(pin)) return json({ error: "invalid_pin_format" }, 400);

  try {
    const lock = await getPosLockState();

    if (!lock.enabled) return json({ unlocked: true });

    if (!lock.hasPin) return json({ error: "pos_lock_unconfigured" }, 409);

    const throttle = await getUnlockLock(attemptKey);

    if (throttle.locked) return rateLimited(throttle.retryAfterMs);

    if (!(await verifyPosPin(pin, lock.pinHash))) {
      const result = await recordFailedUnlock(attemptKey);

      if (result.locked) return rateLimited(result.retryAfterMs);

      return json({ error: "invalid_pin" }, 401);
    }

    await clearUnlockAttempts(attemptKey);

    const response = json({ unlocked: true });

    response.cookies.set(
      posUnlockCookieName(shopSlug),
      await createPosUnlockToken(shopSlug, lock.version),
      getPosUnlockCookieOptions(),
    );

    return response;
  } catch (error) {
    console.error("[pos] Failed to unlock:", error);

    return json({ error: "unlock_failed" }, 500);
  }
}
