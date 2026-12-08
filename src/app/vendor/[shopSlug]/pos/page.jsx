import { notFound } from "next/navigation";

import { listShopProducts } from "lib/products";
import { toClientProduct } from "lib/products/fields";
import { getShopBySlug } from "lib/shops";
import { PosPageView } from "pages-sections/vendor-dashboard/pos/page-view";

export const metadata = {
  title: "Point of Sale - Vendor Dashboard",
};

export const dynamic = "force-dynamic";

// The vendor layout already re-checks shop membership; the catalogue is still
// re-read scoped to the shop from the URL so a vendor only ever rings up their
// own products. Drafts are included so a market stall can sell stock that is not
// yet published online.
export default async function VendorPosPage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const products = await listShopProducts(shopSlug);

  return (
    <PosPageView shopSlug={shopSlug} products={products.map(toClientProduct)} />
  );
}
