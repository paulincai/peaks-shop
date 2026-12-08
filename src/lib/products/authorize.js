import { getSession } from "lib/auth/server";
import { canManageShop, getShopBySlug, resolveShopRole } from "lib/shops";

// Single authorization helper for the product API: resolves the caller and
// confirms they can manage the given shop by re-checking live membership,
// matching the vendor layout's authorization boundary. Returns a status code
// for the failure cases so routes can respond consistently.
export async function authorizeShopManager(shopSlug) {
  const session = await getSession();

  if (!session) return { error: "unauthenticated", status: 401 };

  const shop = await getShopBySlug(shopSlug);

  if (!shop) return { error: "not_found", status: 404 };

  if (!canManageShop(resolveShopRole(shop, session.sub))) {
    return { error: "forbidden", status: 403 };
  }

  return { session, shop };
}
