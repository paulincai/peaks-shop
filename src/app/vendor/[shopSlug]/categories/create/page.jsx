import { notFound } from "next/navigation";

import { listShopCategories } from "lib/categories";
import { getShopBySlug } from "lib/shops";
import { VendorCreateCategoryPageView } from "pages-sections/vendor-dashboard/categories/page-view";

export const metadata = {
  title: "Create Category - Vendor Dashboard",
};

export default async function VendorCategoryCreatePage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const categories = await listShopCategories(shopSlug);

  return (
    <VendorCreateCategoryPageView shopSlug={shopSlug} categories={categories} />
  );
}
