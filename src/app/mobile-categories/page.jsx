import MobileCategoriesPageView from "./page-view";

// API FUNCTIONS
import api from "utils/__api__/layout";

// Utility surface, not a landing page.
export const metadata = { robots: { index: false, follow: false } };

export default async function MobileCategories() {
  const data = await api.getLayoutData();
  return <MobileCategoriesPageView data={data} />;
}
