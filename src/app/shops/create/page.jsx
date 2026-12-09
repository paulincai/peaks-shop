import { redirect } from "next/navigation";

import { loginPath } from "lib/auth/paths";
import { getCurrentUser } from "lib/auth/server";
import { getShopMembership } from "lib/shops";
import { CreateShopPageView } from "pages-sections/shops/create-shop/page-view";

export const metadata = {
  title: "Open a Shop",
  description: "Create your shop and start selling on Peaks Sports.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CreateShop() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(loginPath("/shops/create"));
  }

  const membership = await getShopMembership(user.sub);

  return (
    <CreateShopPageView
      user={user}
      existingShop={
        membership
          ? { name: membership.shop.name, slug: membership.shop.slug }
          : null
      }
    />
  );
}
