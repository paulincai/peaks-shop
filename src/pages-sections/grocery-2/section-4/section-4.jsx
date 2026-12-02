// API FUNCTIONS
import api from "utils/__api__/grocery-2";

// LOCAL CUSTOM COMPONENTS
import DiscountCarousel from "./discount-carousel";

export default async function Section4() {
  const discountBanners = await api.getDiscountBannerList();
  return <DiscountCarousel discountBanners={discountBanners} />;
}
