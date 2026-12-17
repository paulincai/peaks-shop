import { NextResponse } from "next/server";

import { authenticateShopApiKey } from "lib/api-keys";
import {
  businessParts,
  daysBetweenDateOnly,
  getShopSalesReport,
  isValidDateOnly,
} from "lib/reports/sales";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_RANGE_DAYS = 400;

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(request) {
  const auth = await authenticateShopApiKey(request);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const params = new URL(request.url).searchParams;
  const yearParam = params.get("year");
  const fromParam = params.get("from");
  const toParam = params.get("to");
  const now = new Date();

  let query;

  if (yearParam !== null && yearParam !== "") {
    if (fromParam || toParam) {
      return json({ error: "invalid_range" }, 400);
    }

    if (!/^\d{4}$/.test(yearParam)) {
      return json({ error: "invalid_year" }, 400);
    }

    const year = Number(yearParam);

    if (year < 2000 || year > 2100) {
      return json({ error: "invalid_year" }, 400);
    }

    query = { year };
  } else if (fromParam || toParam) {
    if (!isValidDateOnly(fromParam) || !isValidDateOnly(toParam)) {
      return json({ error: "invalid_date" }, 400);
    }

    if (fromParam > toParam) return json({ error: "invalid_range" }, 400);

    if (daysBetweenDateOnly(fromParam, toParam) + 1 > MAX_RANGE_DAYS) {
      return json({ error: "range_too_long" }, 400);
    }

    query = { from: fromParam, to: toParam };
  } else {
    query = { year: businessParts(now).year };
  }

  const report = await getShopSalesReport({
    shopSlug: auth.shop.slug,
    ...query,
    now,
  });

  return json({
    shop: {
      slug: auth.shop.slug,
      name: auth.shop.name,
    },
    ...report,
  });
}
