import { notFound } from "next/navigation";

import { getShopCategory, listShopCategories } from "lib/categories";
import { VendorEditCategoryPageView } from "pages-sections/vendor-dashboard/categories/page-view";

export const metadata = {
  title: "Edit Category - Vendor Dashboard",
};

export default async function VendorCategoryEditPage({ params }) {
  const { shopSlug, id } = await params;

  const category = await getShopCategory(shopSlug, id);

  if (!category) notFound();

  const categories = await listShopCategories(shopSlug);

  return (
    <VendorEditCategoryPageView
      shopSlug={shopSlug}
      category={category}
      categories={categories}
    />
  );
}
