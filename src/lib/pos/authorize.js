import { isPosUnlocked } from "lib/pos/lock";
import { authorizeShopManager } from "lib/products/authorize";
import { getPosLockState } from "lib/store-settings";

export async function authorizePosShop(shopSlug) {
  const auth = await authorizeShopManager(shopSlug);

  if (auth.error) return auth;

  const lock = await getPosLockState();

  if (!lock.enabled) return auth;

  if (!lock.hasPin) return { error: "pos_lock_unconfigured", status: 409 };

  if (!(await isPosUnlocked(shopSlug, lock.version))) {
    return { error: "pos_locked", status: 423 };
  }

  return auth;
}
