import { notFound } from "next/navigation";

import { listShopSales } from "lib/sales";
import { toClientSale } from "lib/sales/fields";
import { getShopBySlug } from "lib/shops";
import { VendorSalesPageView } from "pages-sections/vendor-dashboard/sales/page-view";

export const metadata = {
  title: "Sales - Vendor Dashboard",
};

export const dynamic = "force-dynamic";

// Read-only in-person sales history, scoped to the shop from the URL.
export default async function VendorSalesPage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const sales = await listShopSales(shopSlug);

  return (
    <VendorSalesPageView shopSlug={shopSlug} sales={sales.map(toClientSale)} />
  );
}
