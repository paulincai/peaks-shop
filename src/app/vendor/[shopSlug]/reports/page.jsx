import { notFound } from "next/navigation";

import { getShopSalesReport } from "lib/reports/sales";
import { getShopBySlug } from "lib/shops";
import { getStripeCurrency } from "lib/stripe";
import VendorReportsPageView from "pages-sections/vendor-dashboard/reports/page-view";

export const metadata = {
  title: "Reports - Vendor Dashboard",
};

export const dynamic = "force-dynamic";

export default async function VendorReportsPage({ params, searchParams }) {
  const { shopSlug } = await params;
  const query = await searchParams;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const now = new Date();
  const currentYear = Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dubai",
      year: "numeric",
    }).format(now),
  );
  const requestedYear = Number(query?.year);
  const year =
    Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= 2100
      ? requestedYear
      : currentYear;

  const [report, previousReport] = await Promise.all([
    getShopSalesReport({ shopSlug, year }),
    getShopSalesReport({ shopSlug, year: year - 1 }),
  ]);

  const yearSet = new Set();
  for (let offset = 0; offset < 5; offset += 1) yearSet.add(currentYear - offset);
  yearSet.add(year);
  const years = [...yearSet].sort((a, b) => b - a);

  return (
    <VendorReportsPageView
      shopSlug={shopSlug}
      year={year}
      years={years}
      report={report}
      previousYear={previousReport.totals}
      currency={getStripeCurrency().toUpperCase()}
    />
  );
}
