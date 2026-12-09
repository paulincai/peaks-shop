import { FashionEndpoints } from "./__db__/fashion-3";
import { RelatedProductsEndpoints } from "./__db__/related-products";
import { ShopEndpoints } from "./__db__/shop";
import { SalesEndpoints } from "./__db__/sales";
import { VendorEndpoints } from "./__db__/vendor";
import { ProductsEndpoints } from "./__db__/products";
import { LayoutEndpoints } from "./__db__/layout";
import { CartEndpoints } from "./__db__/cart";
export const MockEndPoints = (Mock) => {
  FashionEndpoints(Mock);
  ShopEndpoints(Mock);
  SalesEndpoints(Mock);
  VendorEndpoints(Mock);
  ProductsEndpoints(Mock);
  RelatedProductsEndpoints(Mock);
  LayoutEndpoints(Mock);
  CartEndpoints(Mock);
  Mock.onAny().passThrough();
};
