import { notFound } from "next/navigation";

import { getShopBySlug } from "lib/shops";
import { listCategoryOptions } from "lib/products";
import { VendorProductCreatePageView } from "pages-sections/vendor-dashboard/products/page-view";

export const metadata = {
  title: "Add Product - Vendor Dashboard",
};

export default async function VendorProductCreatePage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const categories = await listCategoryOptions(shopSlug);

  return (
    <VendorProductCreatePageView shopSlug={shopSlug} categories={categories} />
  );
}
