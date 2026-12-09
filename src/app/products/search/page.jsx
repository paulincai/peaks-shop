// PAGE VIEW COMPONENT
import { ProductSearchPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import { getFilters, getProducts } from "utils/__api__/product-search";
export const metadata = {
  title: "Search the Peaks Sports Store",
  description: "Search official Peaks Sports apparel and gear.",
  robots: {
    index: false,
    follow: true,
    googleBot: { index: false, follow: true },
  },
};

// ==============================================================

// ==============================================================

export default async function ProductSearch({ searchParams }) {
  const { q, page, sort, sale, prices, colors, brands, rating, category } =
    await searchParams;
  const [filters, data] = await Promise.all([
    getFilters(),
    getProducts({
      q,
      page,
      sort,
      sale,
      prices,
      colors,
      brands,
      rating,
      category,
    }),
  ]);
  return (
    <ProductSearchPageView
      filters={filters}
      products={data.products}
      pageCount={data.pageCount}
      totalProducts={data.totalProducts}
      lastIndex={data.lastIndex}
      firstIndex={data.firstIndex}
    />
  );
}
