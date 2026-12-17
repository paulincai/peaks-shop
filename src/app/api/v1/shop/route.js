import { NextResponse } from "next/server";

import { authenticateShopApiKey } from "lib/api-keys";
import { getStoreSettings } from "lib/store-settings";
import { getStripeCurrency } from "lib/stripe";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(request) {
  const auth = await authenticateShopApiKey(request);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const settings = await getStoreSettings();

  return json({
    shop: {
      slug: auth.shop.slug,
      name: auth.shop.name,
      status: auth.shop.status,
    },
    currency: getStripeCurrency().toUpperCase(),
    vatRate: Number(settings?.vatRate) || 0,
    timezone: "Asia/Dubai",
    apiVersion: "v1",
  });
}
