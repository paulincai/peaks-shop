import { notFound } from "next/navigation";

import { isPosUnlocked } from "lib/pos/lock";
import { listShopProducts } from "lib/products";
import { toClientProduct } from "lib/products/fields";
import { getShopBySlug } from "lib/shops";
import { getPosLockState } from "lib/store-settings";
import {
  PosLockScreen,
  PosPageView,
} from "pages-sections/vendor-dashboard/pos/page-view";

export const metadata = {
  title: "Point of Sale - Vendor Dashboard",
};

export const dynamic = "force-dynamic";

// The vendor layout already re-checks shop membership; the catalogue is still
// re-read scoped to the shop from the URL so a vendor only ever rings up their
// own products. Drafts are included so a market stall can sell stock that is not
// yet published online.
export default async function VendorPosPage({ params }) {
  const { shopSlug } = await params;

  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  // When the store has enabled the POS lock, the PIN gate is enforced before
  // the product catalogue is loaded or serialized into the page.
  const lock = await getPosLockState();

  if (lock.enabled && !(await isPosUnlocked(shopSlug, lock.version))) {
    return (
      <PosLockScreen
        shopSlug={shopSlug}
        shopName={shop.name}
        configured={lock.hasPin}
      />
    );
  }

  const products = await listShopProducts(shopSlug);

  return (
    <PosPageView
      shopSlug={shopSlug}
      products={products.map(toClientProduct)}
      lockEnabled={lock.enabled}
    />
  );
}
