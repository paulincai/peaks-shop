import { notFound } from "next/navigation";

import { listShopApiKeys } from "lib/api-keys";
import { getShopBySlug } from "lib/shops";
import VendorApiKeysPageView from "pages-sections/vendor-dashboard/api-keys/page-view";

export const metadata = {
  title: "API Keys - Vendor Dashboard",
};

export const dynamic = "force-dynamic";

export default async function VendorApiKeysPage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const apiKeys = await listShopApiKeys(shopSlug);

  return <VendorApiKeysPageView shopSlug={shopSlug} apiKeys={apiKeys} />;
}
