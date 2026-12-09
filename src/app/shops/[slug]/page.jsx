import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import { ShopDetailsPageView } from "pages-sections/shops/page-view";

// API FUNCTIONS
import api from "utils/__api__/shop";
import { getFilters } from "utils/__api__/product-search";

// CUSTOM DATA MODEL

export const metadata = {
  title: "Shop",
  description: "Shop official Peaks Sports apparel and gear.",
  robots: {
    index: false,
    follow: true,
  },
};
export default async function ShopDetails({ params }) {
  const { slug } = await params;
  const shop = await api.getProductsBySlug(slug);
  const filters = await getFilters();
  if (!shop) notFound();
  return <ShopDetailsPageView shop={shop} filters={filters} />;
}
