import { notFound, redirect } from "next/navigation";

import VendorDashboardLayout from "components/layouts/vendor-dashboard";
import { loginPath } from "lib/auth/paths";
import { getCurrentUser } from "lib/auth/server";
import { canManageShop, getShopBySlug, resolveShopRole, toSessionShop } from "lib/shops";

// Every vendor page lives under /vendor/[shopSlug], so this guard is the single
// authorization boundary for the whole vendor area: it re-resolves the shop from
// the URL and re-checks live membership on each request instead of trusting the
// role cached in the session cookie.
export default async function VendorShopLayout({ children, params }) {
  const { shopSlug } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(loginPath(`/vendor/${shopSlug}`));
  }

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const role = resolveShopRole(shop, user.sub);

  // Plain staff can be listed on a shop but must not reach the vendor dashboard.
  if (!canManageShop(role)) notFound();

  return (
    <VendorDashboardLayout user={user} shop={toSessionShop(shop, role)}>
      {children}
    </VendorDashboardLayout>
  );
}
