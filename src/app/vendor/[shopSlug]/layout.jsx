import { notFound, redirect } from "next/navigation";

import VendorDashboardLayout from "components/layouts/vendor-dashboard";
import { loginPath } from "lib/auth/paths";
import { getCurrentUser } from "lib/auth/server";
import { canManageShop, getShopBySlug, resolveShopRole, toSessionShop } from "lib/shops";
import { getUser as getProfile } from "utils/__api__/users";

// Every vendor page lives under /vendor/[shopSlug], so this guard is the single
// authorization boundary for the whole vendor area: it re-resolves the shop from
// the URL and re-checks live membership on each request instead of trusting the
// role cached in the session cookie.
// Private dashboard: keep the whole area out of search indexes.
export const metadata = { robots: { index: false, follow: false } };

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

  // The session cookie only carries the name from login, which can be empty or
  // stale after a profile edit. The `users` document is the canonical, editable
  // display name, so resolve it for the personalized dashboard greeting. The
  // profile loader is request-cached, so a page that also needs it shares one read.
  const profile = await getProfile();
  const displayName = (profile?.name || user.name || "").trim();

  return (
    <VendorDashboardLayout
      user={{ ...user, name: displayName }}
      shop={toSessionShop(shop, role)}
    >
      {children}
    </VendorDashboardLayout>
  );
}
