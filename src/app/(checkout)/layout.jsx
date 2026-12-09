import ShopLayout3 from "components/layouts/shop-layout-3";

// API FUNCTIONS
import api from "utils/__api__/layout";
// These routes are private or duplicate the storefront chrome; never index them.
export const metadata = { robots: { index: false, follow: false } };

export default async function CheckoutGroupLayout({
  children
}) {
  const data = await api.getLayoutData();
  return <ShopLayout3 data={data} showNavigation={false}>{children}</ShopLayout3>;
}