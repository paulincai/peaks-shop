import { NextResponse } from "next/server";

import { authenticateShopApiKey } from "lib/api-keys";
import {
  businessParts,
  daysBetweenDateOnly,
  isValidDateOnly,
  listShopTransactions,
} from "lib/reports/sales";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_RANGE_DAYS = 400;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const CHANNELS = ["online", "pos"];

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(request) {
  const auth = await authenticateShopApiKey(request);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const params = new URL(request.url).searchParams;
  const now = new Date();
  const currentYear = businessParts(now).year;

  let from = params.get("from");
  let to = params.get("to");

  if (!from && !to) {
    from = `${currentYear}-01-01`;
    to = `${currentYear}-12-31`;
  } else if (!from || !to) {
    return json({ error: "invalid_date" }, 400);
  }

  if (!isValidDateOnly(from) || !isValidDateOnly(to)) {
    return json({ error: "invalid_date" }, 400);
  }

  if (from > to) return json({ error: "invalid_range" }, 400);

  if (daysBetweenDateOnly(from, to) + 1 > MAX_RANGE_DAYS) {
    return json({ error: "range_too_long" }, 400);
  }

  const channel = params.get("channel") || undefined;

  if (channel && !CHANNELS.includes(channel)) {
    return json({ error: "invalid_channel" }, 400);
  }

  const productId = (params.get("productId") || "").trim() || undefined;

  if (productId && productId.length > 100) {
    return json({ error: "invalid_product" }, 400);
  }

  const limitParam = params.get("limit");
  let limit = DEFAULT_LIMIT;

  if (limitParam !== null && limitParam !== "") {
    const parsed = Number(limitParam);

    if (!Number.isInteger(parsed) || parsed < 1) {
      return json({ error: "invalid_limit" }, 400);
    }

    limit = Math.min(MAX_LIMIT, parsed);
  }

  const result = await listShopTransactions({
    shopSlug: auth.shop.slug,
    from,
    to,
    channel,
    productId,
    cursor: params.get("cursor") || undefined,
    limit,
  });

  if (result.error) return json({ error: result.error }, 400);

  return json({
    transactions: result.transactions,
    nextCursor: result.nextCursor,
    hasMore: result.hasMore,
  });
}
