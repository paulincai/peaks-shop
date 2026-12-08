import ShopLayout3 from "components/layouts/shop-layout-3";

// API FUNCTIONS
import api from "utils/__api__/layout";

// The storefront home uses the full shop chrome (Peaks Sports branded top bar
// and the Peaks Sports footer) with no embed restrictions, so vendors and
// platform admins keep full access to their functions. The demo top navigation
// is intentionally hidden: its links belong to the shop template, not the
// actual shop, and account/support live in the header account menu instead.
export default async function StoreLayout({ children }) {
  const data = await api.getLayoutData();
  return <ShopLayout3 data={data} showNavigation={false}>{children}</ShopLayout3>;
}
