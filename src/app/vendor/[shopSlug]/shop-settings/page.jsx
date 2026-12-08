import { notFound } from "next/navigation";

import { getShopBySlug } from "lib/shops";
import { toClientShop } from "lib/shops/fields";
import { ShopSettingsPageView } from "pages-sections/vendor-dashboard/shop-settings/page-view";

export const metadata = {
  title: "Shop Settings - Bazaar Next.js E-commerce Template",
  description: `Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store`,
  authors: [{
    name: "UI-LIB",
    url: "https://ui-lib.com"
  }],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"]
};

// The vendor layout only puts a compact shop (id, slug, name, role) in the
// session/layout context, so the settings form has nothing to prefill from.
// Load the full shop here and hand the form plain, serializable fields.
export default async function ShopSettings({ params }) {
  const { shopSlug } = await params;
  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  return (
    <ShopSettingsPageView
      shop={toClientShop(shop)}
    />
  );
}
