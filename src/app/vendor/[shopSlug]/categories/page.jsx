import { notFound } from "next/navigation";

import { listShopCategories } from "lib/categories";
import { getShopBySlug } from "lib/shops";
import { VendorCategoriesPageView } from "pages-sections/vendor-dashboard/categories/page-view";

export const metadata = {
  title: "Categories - Vendor Dashboard",
};

// The vendor layout already re-checks shop membership, but the category list is
// still scoped to the shop from the URL so one vendor never sees another's.
export default async function VendorCategoriesPage({ params, searchParams }) {
  const { shopSlug } = await params;
  const { q } = await searchParams;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  let categories = await listShopCategories(shopSlug);

  const query = typeof q === "string" ? q.trim().toLowerCase() : "";

  if (query) {
    categories = categories.filter((category) =>
      String(category.name || "")
        .toLowerCase()
        .includes(query),
    );
  }

  return (
    <VendorCategoriesPageView shopSlug={shopSlug} categories={categories} />
  );
}
