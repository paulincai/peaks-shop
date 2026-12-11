import ProductGrid from "components/product-grid";

import { STOREFRONT_SHOP_SLUG, listStorefrontProducts } from "lib/products";
import { toStorefrontProduct } from "lib/products/fields";

// The embeddable shop home reuses the live storefront catalogue instead of the
// template's static Flash Sale data.
export default async function EmbedShopProducts() {
  const products = (await listStorefrontProducts(STOREFRONT_SHOP_SLUG, 12)).map(
    (product) => toStorefrontProduct(product),
  );

  return <ProductGrid products={products} title="Shop" />;
}
