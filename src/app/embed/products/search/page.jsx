// PAGE VIEW COMPONENT
import { ProductSearchPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import { getFilters, getProducts } from "utils/__api__/product-search";

export const metadata = {
  title: "Search"
};

export default async function EmbedProductSearch({
  searchParams
}) {
  const {
    q,
    page,
    sort,
    sale,
    prices,
    colors,
    brands,
    rating,
    category
  } = await searchParams;
  const [filters, data] = await Promise.all([getFilters(), getProducts({
    q,
    page,
    sort,
    sale,
    prices,
    colors,
    brands,
    rating,
    category
  })]);
  return <ProductSearchPageView filters={filters} products={data.products} pageCount={data.pageCount} totalProducts={data.totalProducts} lastIndex={data.lastIndex} firstIndex={data.firstIndex} />;
}
