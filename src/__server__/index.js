import { RelatedProductsEndpoints } from "./__db__/related-products";
import { VendorEndpoints } from "./__db__/vendor";
import { ProductsEndpoints } from "./__db__/products";
import { LayoutEndpoints } from "./__db__/layout";
import { CartEndpoints } from "./__db__/cart";
export const MockEndPoints = (Mock) => {
  VendorEndpoints(Mock);
  ProductsEndpoints(Mock);
  RelatedProductsEndpoints(Mock);
  LayoutEndpoints(Mock);
  CartEndpoints(Mock);
  Mock.onAny().passThrough();
};
