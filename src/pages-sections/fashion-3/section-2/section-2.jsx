import ProductGrid from "components/product-grid";

// API FUNCTIONS
import api from "utils/__api__/fashion-3";
export default async function Section3() {
  const products = await api.getProducts();
  return <ProductGrid products={products} title="Flash Sale" />;
}
