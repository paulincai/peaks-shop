import { redirect } from "next/navigation";

import { loginPath } from "lib/auth/paths";
import { getCurrentUser } from "lib/auth/server";
import { getVendorMembership } from "lib/shops";

export const dynamic = "force-dynamic";

// /vendor/pos has no shop of its own; resolve the vendor's shop and send them to
// its POS, mirroring the /vendor redirector.
export default async function VendorPosIndex() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(loginPath("/vendor/pos"));
  }

  const membership = await getVendorMembership(user.sub);

  if (!membership) redirect("/shops/create");

  redirect(`/vendor/${membership.shop.slug}/pos`);
}
