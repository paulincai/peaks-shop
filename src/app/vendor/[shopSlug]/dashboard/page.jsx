import { notFound } from "next/navigation";

import { getVendorDashboard } from "lib/dashboard";
import { getShopBySlug } from "lib/shops";
import { DashboardPageView } from "pages-sections/vendor-dashboard/dashboard/page-view";

export const metadata = {
  title: "Vendor Dashboard - Peaks Sports",
  description: "Live sales and profitability for your shop.",
};

// The dashboard reads the shop's paid sales and orders on every request, so it
// must never be cached or prerendered with stale (or empty) figures.
export const dynamic = "force-dynamic";

export default async function VendorDashboard({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const data = await getVendorDashboard(shopSlug);

  return <DashboardPageView data={data} />;
}
