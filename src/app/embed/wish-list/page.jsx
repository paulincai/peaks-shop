import { WishListPageView } from "pages-sections/customer-dashboard/wish-list";

// API FUNCTIONS
import { getWishListProducts } from "utils/__api__/wish-list";

export const metadata = {
  title: "Wish List"
};

export default async function WishList({
  searchParams
}) {
  const {
    page
  } = await searchParams;
  const data = await getWishListProducts(+page || 1);
  return <WishListPageView products={data.products} totalPages={data.totalPages} page={data.page} />;
}
