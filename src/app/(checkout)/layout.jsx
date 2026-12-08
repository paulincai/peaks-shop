import ShopLayout3 from "components/layouts/shop-layout-3";

// API FUNCTIONS
import api from "utils/__api__/layout";
export default async function CheckoutGroupLayout({
  children
}) {
  const data = await api.getLayoutData();
  return <ShopLayout3 data={data} showNavigation={false}>{children}</ShopLayout3>;
}