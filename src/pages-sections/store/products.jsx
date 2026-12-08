import ProductGrid from "components/product-grid";

// API FUNCTIONS
import api from "utils/__api__/fashion-3";

// The storefront product area. It lists the shop's products without a section
// headline so it reads as the full catalogue rather than a promo rail.
export default async function StoreProducts() {
  const products = await api.getProducts();

  return <ProductGrid products={products} />;
}
