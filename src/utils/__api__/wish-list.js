// Wish list items are not persisted yet (there is no favorites collection or
// API), so the dashboard renders an empty list instead of the template's demo
// products. Kept as a reader so /wish-list and /embed/wish-list show the same
// empty state as the other customer dashboard sections.
export const getWishListProducts = async (page = 1) => {
  return { products: [], totalPages: 0, page: 1 };
};
