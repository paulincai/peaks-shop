import { notFound } from "next/navigation";

import { getShopBySlug } from "lib/shops";
import { listShopProducts } from "lib/products";
import { toClientProduct } from "lib/products/fields";
import { VendorProductsPageView } from "pages-sections/vendor-dashboard/products/page-view";

export const metadata = {
  title: "Products - Vendor Dashboard",
};

// The vendor layout already re-checks shop membership, but the product list is
// still scoped to the shop from the URL so one vendor never sees another's
// catalog.
export default async function VendorProductsPage({ params, searchParams }) {
  const { shopSlug } = await params;
  const { q } = await searchParams;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  let products = await listShopProducts(shopSlug);

  const query = typeof q === "string" ? q.trim().toLowerCase() : "";

  if (query) {
    products = products.filter((product) =>
      String(product.name || "")
        .toLowerCase()
        .includes(query),
    );
  }

  return (
    <VendorProductsPageView
      shopSlug={shopSlug}
      products={products.map(toClientProduct)}
    />
  );
}
