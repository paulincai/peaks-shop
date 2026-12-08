import { notFound } from "next/navigation";

import { getShopProduct, listCategoryOptions } from "lib/products";
import { toClientProduct } from "lib/products/fields";
import { VendorProductEditPageView } from "pages-sections/vendor-dashboard/products/page-view";

export const metadata = {
  title: "Edit Product - Vendor Dashboard",
};

export default async function VendorProductEditPage({ params }) {
  const { shopSlug, id } = await params;

  const product = await getShopProduct(shopSlug, id);

  if (!product) notFound();

  const categories = await listCategoryOptions(shopSlug);

  return (
    <VendorProductEditPageView
      shopSlug={shopSlug}
      product={toClientProduct(product)}
      categories={categories}
    />
  );
}
