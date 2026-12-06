import { redirect } from "next/navigation";

import { loginPath } from "lib/auth/paths";
import { getCurrentUser } from "lib/auth/server";
import { getVendorMembership } from "lib/shops";

export const dynamic = "force-dynamic";

// /vendor has no shop of its own; send the user to the dashboard of the shop
// they own or administer, or to shop creation when they have none yet.
export default async function VendorIndex() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(loginPath("/vendor"));
  }

  const membership = await getVendorMembership(user.sub);

  if (!membership) redirect("/shops/create");

  redirect(`/vendor/${membership.shop.slug}/dashboard`);
}
