// Editable shop profile fields and their client projection, shared by the
// shop-settings form (client), the page that prefills it, and the PUT route
// that persists it, so the three copies cannot drift apart. This module must
// stay dependency-free so it can be imported from client components.
export const SHOP_EDITABLE_FIELDS = [
  "name",
  "phone",
  "category",
  "description",
  "address",
];

export function toClientShop(shop) {
  return {
    slug: shop?.slug || "",
    name: shop?.name || "",
    phone: shop?.phone || "",
    category: shop?.category || "",
    description: shop?.description || "",
    address: shop?.address || "",
  };
}
