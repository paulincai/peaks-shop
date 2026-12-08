import ProductGrid from "components/product-grid";

// API FUNCTIONS
import { listStorefrontProducts, STOREFRONT_SHOP_SLUG } from "lib/products";
import { toStorefrontProduct } from "lib/products/fields";

// The storefront product area. It lists the shop's published products without a
// section headline so it reads as the full catalogue rather than a promo rail.
export default async function StoreProducts() {
  const products = (await listStorefrontProducts(STOREFRONT_SHOP_SLUG)).map(
    (product) => toStorefrontProduct(product),
  );

  return (
    <div id="catalog" style={{ scrollMarginTop: 80 }}>
      <ProductGrid products={products} />
    </div>
  );
}
