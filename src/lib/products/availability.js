import { readProductSizes } from "./fields";

// Availability helpers shared by the product page, storefront cards, the quick
// view, the cart, and the vendor list. Kept dependency-free (only importing the
// equally dependency-free fields module) so client components can use it.

// Normalizes a product document's `sizes` into `{ size, stock }` rows, tolerating
// the legacy string-array form (those entries read as zero stock).
export function normalizeSizes(product) {
  return readProductSizes(product?.sizes);
}

export function getSizeStock(product, size) {
  const entry = normalizeSizes(product).find((item) => item.size === size);

  return entry ? entry.stock : 0;
}

export function isSizeInStock(product, size) {
  if (!size) return false;

  return getSizeStock(product, size) > 0;
}

export function availableSizes(product) {
  return normalizeSizes(product).filter((item) => item.stock > 0);
}

// A product is buyable when at least one size has stock. Products without any
// size rows (legacy scalar-only catalogue) fall back to the scalar `stock`.
export function isProductAvailable(product) {
  const sizes = normalizeSizes(product);

  if (sizes.length > 0) return sizes.some((item) => item.stock > 0);

  return Number(product?.stock) > 0;
}

// The scalar total shown in the vendor list and used for sorting. Mirrors the
// derived `stock` maintained on write, with the scalar fallback for products
// that have no size rows.
export function totalStock(product) {
  const sizes = normalizeSizes(product);

  if (sizes.length > 0) {
    return sizes.reduce((total, item) => total + item.stock, 0);
  }

  return Number(product?.stock) || 0;
}
