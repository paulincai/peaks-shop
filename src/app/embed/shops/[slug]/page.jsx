import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import { ShopDetailsPageView } from "pages-sections/shops/page-view";

// API FUNCTIONS
import api from "utils/__api__/shop";
import { getFilters } from "utils/__api__/product-search";

export const metadata = {
  title: "Shop Details"
};

export default async function EmbedShopDetails({
  params
}) {
  const {
    slug
  } = await params;
  const shop = await api.getProductsBySlug(slug);
  const filters = await getFilters();
  if (!shop) notFound();
  return <ShopDetailsPageView shop={shop} filters={filters} />;
}
