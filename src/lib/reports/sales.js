import connectDB from "lib/mongodb";
import { num, round2 } from "lib/numbers";
import {
  computeShippingShare,
  priceTransaction,
} from "lib/dashboard/profitability";
import { getStoreSettings } from "lib/store-settings";
import Order from "models/Order.model";
import Product from "models/Product.model";
import Sale from "models/Sale.model";

/**
 * Shared shop sales reporting library. Server-only (mongoose + models).
 *
 * Online orders and POS sales are normalized into one transaction shape so the
 * vendor dashboard, the Reports page and the read-only Shop API v1 all agree on
 * pricing, discounts, VAT carve-out, card fees and shipping attribution.
 */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const BUSINESS_TIME_ZONE = "Asia/Dubai";
// The UAE has no daylight saving, so Asia/Dubai is a fixed UTC+4.
const BUSINESS_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const businessPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  timeZone: BUSINESS_TIME_ZONE,
});

export function businessParts(date) {
  const value = date instanceof Date ? date : new Date(date);
  const parts = {};

  for (const part of businessPartsFormatter.formatToParts(value)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
  };
}

const pad2 = (value) => String(value).padStart(2, "0");

export function businessDateString(date) {
  const { year, month, day } = businessParts(date);

  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function startOfBusinessDay(date) {
  const { year, month, day } = businessParts(date);

  return new Date(Date.UTC(year, month - 1, day) - BUSINESS_OFFSET_MS);
}

export function startOfBusinessMonth(date) {
  const { year, month } = businessParts(date);

  return new Date(Date.UTC(year, month - 1, 1) - BUSINESS_OFFSET_MS);
}

export function startOfPreviousBusinessMonth(date) {
  const { year, month } = businessParts(date);

  return new Date(Date.UTC(year, month - 2, 1) - BUSINESS_OFFSET_MS);
}

export function startOfBusinessYear(date) {
  const { year } = businessParts(date);

  return new Date(Date.UTC(year, 0, 1) - BUSINESS_OFFSET_MS);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

// --- Date-only (YYYY-MM-DD) helpers ----------------------------------------

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateOnly(value) {
  if (typeof value !== "string") return false;

  const match = value.match(DATE_ONLY_PATTERN);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function addDaysToDateOnly(dateOnly, days) {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day) + days * DAY_MS);

  return date.toISOString().slice(0, 10);
}

export function daysBetweenDateOnly(from, to) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);

  return Math.round((toMs - fromMs) / DAY_MS);
}

// 00:00 on a Dubai business day, expressed as a UTC instant.
export function businessDayStartUtc(dateOnly) {
  const [year, month, day] = dateOnly.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day) - BUSINESS_OFFSET_MS);
}

function monthKeyOf(dateOnly) {
  return dateOnly.slice(0, 7);
}

function monthStart(key) {
  return `${key}-01`;
}

function monthEnd(key) {
  const [year, month] = key.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return `${key}-${pad2(last)}`;
}

function previousMonthKey(key) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 2, 1));

  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}`;
}

function monthLabel(key) {
  const [, month] = key.split("-").map(Number);

  return MONTHS[month - 1] || key;
}

function monthsBetween(from, to) {
  const keys = [];
  let [year, month] = from.slice(0, 7).split("-").map(Number);
  const [endYear, endMonth] = to.slice(0, 7).split("-").map(Number);

  while (year < endYear || (year === endYear && month <= endMonth)) {
    keys.push(`${year}-${pad2(month)}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return keys;
}

// --- Transaction normalization ----------------------------------------------

function normalizeLine(item, paidPrice) {
  const qty = num(item?.qty);
  const unitPrice = num(paidPrice);
  const rawList = item?.listPrice;
  const hasList = rawList !== null && rawList !== undefined && Number.isFinite(Number(rawList));
  // Legacy rows without a snapshot treat the paid price as the list price, so
  // the discount reads as zero rather than inventing one.
  const listUnitPrice = hasList ? num(rawList) : unitPrice;
  const discountUnit = Math.max(0, round2(listUnitPrice - unitPrice));
  const lineGrossList = round2(listUnitPrice * qty);
  const lineNet = round2(unitPrice * qty);
  const lineDiscount = Math.max(0, round2(lineGrossList - lineNet));

  return {
    productId: String(item?.productId || ""),
    title: item?.title || "",
    sku: item?.sku || "",
    size: item?.size || "",
    color: item?.color || "",
    qty,
    listUnitPrice: round2(listUnitPrice),
    unitPrice: round2(unitPrice),
    discountUnit,
    lineGrossList,
    lineDiscount,
    lineNet,
  };
}

function buildTransaction({
  id,
  channel,
  chargeMethod,
  occurredAt,
  currency,
  items,
  isCard,
  shipping,
  vatRate,
}) {
  if (!occurredAt) return null;

  const date = occurredAt instanceof Date ? occurredAt : new Date(occurredAt);

  if (!Number.isFinite(date.getTime())) return null;

  let grossList = 0;
  let discount = 0;
  let grossSales = 0;
  let units = 0;

  for (const line of items || []) {
    grossList += line.lineGrossList;
    discount += line.lineDiscount;
    grossSales += line.lineNet;
    units += line.qty;
  }

  grossList = round2(grossList);
  discount = round2(discount);
  grossSales = round2(grossSales);

  const priced = priceTransaction(
    { gross: grossSales, units, isCard, shipping },
    vatRate,
  );

  return {
    id: String(id),
    channel,
    chargeMethod,
    occurredAt: date.toISOString(),
    businessDate: businessDateString(date),
    currency: currency || "",
    units,
    grossList,
    discount,
    grossSales,
    vat: round2(priced.vat),
    netRevenue: round2(priced.netRevenue),
    cardFee: round2(priced.cardFee),
    shipping: round2(priced.shipping),
    profit: round2(priced.profit),
    items: items || [],
    // Kept for the dashboard's existing transaction consumers.
    isCard,
    gross: grossSales,
    product:
      items?.[0]?.title || (channel === "pos" ? "In-person sale" : "Online order"),
    itemCount: items?.length || 0,
  };
}

export function buildPosTransaction(sale, vatRate) {
  if (!sale) return null;

  const items = (sale.items || []).map((item) =>
    normalizeLine(item, item?.unitPrice),
  );

  return buildTransaction({
    id: String(sale._id || sale.id),
    channel: "pos",
    chargeMethod: sale.chargeMethod || "cash",
    // POS sales are attributed to when they were rung up.
    occurredAt: sale.createdAt,
    currency: sale.currency || "",
    items,
    isCard: sale.chargeMethod === "card",
    shipping: 0,
    vatRate,
  });
}

export function buildOnlineTransaction(
  order,
  { shopSlug, shopProductIds, vatRate },
) {
  if (!order) return null;

  const allItems = order.items || [];
  const orderUnits = allItems.reduce(
    (total, item) => total + num(item.qty),
    0,
  );

  const shopItems = [];

  for (const item of allItems) {
    const itemShop = String(item.shopSlug || "").trim();

    if (itemShop) {
      if (itemShop !== shopSlug) continue;
    } else if (!shopProductIds?.has(String(item.productId))) {
      continue;
    }

    shopItems.push(item);
  }

  if (shopItems.length === 0) return null;

  const items = shopItems.map((item) => normalizeLine(item, item?.price));
  const units = items.reduce((total, item) => total + item.qty, 0);

  if (units <= 0) return null;

  // One package per order, shared across every unit in it (all shops), so the
  // fixed AED 25 shipping cost is never double-counted across shops.
  const shipping = computeShippingShare(orderUnits, units);

  return buildTransaction({
    id: String(order._id || order.id),
    channel: "online",
    chargeMethod: "card",
    // Attribute online revenue to the moment it was collected, not when the
    // checkout was started, so period boundaries are correct.
    occurredAt: order.paidAt || order.createdAt,
    currency: order.currency || "",
    items,
    isCard: true,
    shipping,
    vatRate,
  });
}

export function buildPosTransactions(sales, vatRate) {
  return (sales || [])
    .map((sale) => buildPosTransaction(sale, vatRate))
    .filter(Boolean);
}

export function buildOnlineTransactions(
  orders,
  { shopSlug, shopProductIds, vatRate },
) {
  return (orders || [])
    .map((order) =>
      buildOnlineTransaction(order, { shopSlug, shopProductIds, vatRate }),
    )
    .filter(Boolean);
}

// --- Loading ----------------------------------------------------------------

async function resolveVatRate(vatRate) {
  if (vatRate !== undefined && vatRate !== null) return num(vatRate);

  const settings = await getStoreSettings();

  return num(settings?.vatRate);
}

async function loadShopProductIdSet(shopSlug) {
  const products = await Product.find({ shopSlug })
    .select("_id")
    .lean();

  return new Set(products.map((product) => String(product._id)));
}

/**
 * Loads every paid transaction for the shop within an inclusive business-date
 * range (either bound may be omitted for open-ended ranges).
 */
async function loadShopTransactions({
  shopSlug,
  from,
  to,
  vatRate,
}) {
  if (!shopSlug) return [];

  await connectDB();

  const rate = await resolveVatRate(vatRate);
  const shopProductIds = await loadShopProductIdSet(shopSlug);

  const saleQuery = { shopSlug, status: "paid" };
  const orderQuery = { status: "paid" };
  const hasRange = Boolean(from || to);

  if (hasRange) {
    const range = {};

    if (from) range.$gte = businessDayStartUtc(from);
    if (to) range.$lt = businessDayStartUtc(addDaysToDateOnly(to, 1));

    saleQuery.createdAt = range;
    orderQuery.$and = [
      {
        $or: [
          { paidAt: range },
          { paidAt: null, createdAt: range },
        ],
      },
    ];
  }

  orderQuery.$and = [
    ...(orderQuery.$and || []),
    {
      $or: [
        { "items.shopSlug": shopSlug },
        { "items.productId": { $in: [...shopProductIds] } },
      ],
    },
  ];

  const [sales, orders] = await Promise.all([
    Sale.find(saleQuery)
      .select("items chargeMethod currency amount subtotal createdAt")
      .lean(),
    Order.find(orderQuery)
      .select("items currency amount createdAt paidAt")
      .lean(),
  ]);

  return [
    ...buildPosTransactions(sales, rate),
    ...buildOnlineTransactions(orders, {
      shopSlug,
      shopProductIds,
      vatRate: rate,
    }),
  ].filter((transaction) => {
    if (from && transaction.businessDate < from) return false;
    if (to && transaction.businessDate > to) return false;
    return true;
  });
}

// --- Cursor pagination ------------------------------------------------------

function compareTransactions(a, b) {
  const timeDiff =
    new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime();

  if (timeDiff !== 0) return timeDiff;

  if (a.channel !== b.channel) return a.channel < b.channel ? 1 : -1;

  if (a.id !== b.id) return a.id < b.id ? 1 : -1;

  return 0;
}

export function encodeTransactionsCursor(transaction) {
  const payload = {
    t: new Date(transaction.occurredAt).getTime(),
    c: transaction.channel,
    i: transaction.id,
  };

  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeTransactionsCursor(cursor) {
  if (!cursor || typeof cursor !== "string") return null;

  try {
    const payload = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    );

    if (
      !payload ||
      typeof payload.t !== "number" ||
      typeof payload.c !== "string" ||
      typeof payload.i !== "string"
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function isAfterCursor(transaction, cursor) {
  const time = new Date(transaction.occurredAt).getTime();

  if (time !== cursor.t) return time < cursor.t;

  if (transaction.channel !== cursor.c) return transaction.channel < cursor.c;

  return transaction.id < cursor.i;
}

export async function listShopTransactions({
  shopSlug,
  from,
  to,
  channel,
  productId,
  cursor,
  limit = 50,
  vatRate,
} = {}) {
  if (!shopSlug) {
    return { transactions: [], nextCursor: null, hasMore: false };
  }

  let cursorPayload = null;

  if (cursor) {
    cursorPayload = decodeTransactionsCursor(cursor);

    if (!cursorPayload) return { error: "invalid_cursor" };
  }

  let transactions = await loadShopTransactions({
    shopSlug,
    from,
    to,
    vatRate,
  });

  if (channel) {
    transactions = transactions.filter(
      (transaction) => transaction.channel === channel,
    );
  }

  if (productId) {
    transactions = transactions.filter((transaction) =>
      transaction.items.some((item) => item.productId === productId),
    );
  }

  transactions.sort(compareTransactions);

  if (cursorPayload) {
    transactions = transactions.filter((transaction) =>
      isAfterCursor(transaction, cursorPayload),
    );
  }

  const size = Math.max(1, Math.min(100, Math.trunc(num(limit, 50)) || 50));
  const page = transactions.slice(0, size);
  const hasMore = transactions.length > size;
  const last = page[page.length - 1];

  return {
    transactions: page,
    nextCursor: hasMore && last ? encodeTransactionsCursor(last) : null,
    hasMore,
  };
}

// --- Report aggregation -----------------------------------------------------

function emptyTotals() {
  return {
    grossList: 0,
    discount: 0,
    grossSales: 0,
    vat: 0,
    netRevenue: 0,
    cardFee: 0,
    shipping: 0,
    profit: 0,
    units: 0,
    transactions: 0,
  };
}

function addTransactionToTotals(totals, transaction) {
  totals.grossList += transaction.grossList;
  totals.discount += transaction.discount;
  totals.grossSales += transaction.grossSales;
  totals.vat += transaction.vat;
  totals.netRevenue += transaction.netRevenue;
  totals.cardFee += transaction.cardFee;
  totals.shipping += transaction.shipping;
  totals.profit += transaction.profit;
  totals.units += transaction.units;
  totals.transactions += 1;
}

function finalizeTotals(totals) {
  const grossList = round2(totals.grossList);
  const discount = round2(totals.discount);
  const grossSales = round2(totals.grossSales);
  const transactions = totals.transactions;

  return {
    grossList,
    discount,
    grossSales,
    vat: round2(totals.vat),
    netRevenue: round2(totals.netRevenue),
    cardFee: round2(totals.cardFee),
    shipping: round2(totals.shipping),
    profit: round2(totals.profit),
    units: totals.units,
    transactions,
    discountRate: grossList > 0 ? Math.round((discount / grossList) * 10000) / 10000 : 0,
    averageOrderValue:
      transactions > 0 ? round2(grossSales / transactions) : 0,
  };
}

export function summarizeSales(transactions) {
  const totals = emptyTotals();

  for (const transaction of transactions || []) {
    addTransactionToTotals(totals, transaction);
  }

  return finalizeTotals(totals);
}

function summarizeByChannel(transactions) {
  const buckets = new Map();

  for (const transaction of transactions || []) {
    const key = transaction.channel || "online";

    if (!buckets.has(key)) buckets.set(key, emptyTotals());

    addTransactionToTotals(buckets.get(key), transaction);
  }

  return [...buckets.entries()]
    .map(([channel, totals]) => ({ channel, ...finalizeTotals(totals) }))
    .sort((a, b) => b.netRevenue - a.netRevenue);
}

function summarizeByProduct(transactions) {
  const buckets = new Map();

  for (const transaction of transactions || []) {
    const txGross = transaction.grossSales;

    for (const line of transaction.items || []) {
      const key = line.productId || `title:${line.title}`;
      const existing = buckets.get(key) || {
        productId: line.productId,
        title: line.title,
        sku: line.sku,
        units: 0,
        grossList: 0,
        discount: 0,
        grossSales: 0,
        netRevenue: 0,
      };

      // Allocate the transaction's VAT proportionally to the line's net sales
      // so product net revenue sums back to the report's net revenue.
      const lineVat =
        txGross > 0 ? transaction.vat * (line.lineNet / txGross) : 0;

      existing.title = line.title || existing.title;
      existing.sku = line.sku || existing.sku;
      existing.units += line.qty;
      existing.grossList += line.lineGrossList;
      existing.discount += line.lineDiscount;
      existing.grossSales += line.lineNet;
      existing.netRevenue += line.lineNet - lineVat;
      buckets.set(key, existing);
    }
  }

  return [...buckets.values()]
    .map((bucket) => ({
      ...bucket,
      grossList: round2(bucket.grossList),
      discount: round2(bucket.discount),
      grossSales: round2(bucket.grossSales),
      netRevenue: round2(bucket.netRevenue),
    }))
    .sort(
      (a, b) =>
        b.netRevenue - a.netRevenue ||
        b.units - a.units ||
        a.title.localeCompare(b.title),
    );
}

export function getRangeLabel(from, to) {
  const yearStart = `${from.slice(0, 4)}-01-01`;
  const yearEnd = `${from.slice(0, 4)}-12-31`;

  if (from === yearStart && to === yearEnd) return from.slice(0, 4);

  return `${from} to ${to}`;
}

export async function getShopSalesReport({
  shopSlug,
  from,
  to,
  year,
  now,
  vatRate,
} = {}) {
  if (!shopSlug) throw new Error("shopSlug is required");

  const nowDate =
    now instanceof Date ? now : now ? new Date(now) : new Date();
  const nowParts = businessParts(nowDate);
  const today = `${nowParts.year}-${pad2(nowParts.month)}-${pad2(nowParts.day)}`;

  let rangeFrom = from;
  let rangeTo = to;

  if (year !== undefined && year !== null && year !== "") {
    const yearNumber = Number(year);

    if (!Number.isInteger(yearNumber) || yearNumber < 2000 || yearNumber > 2100) {
      throw new Error("invalid_year");
    }

    rangeFrom = `${yearNumber}-01-01`;
    rangeTo = `${yearNumber}-12-31`;
  } else if (!rangeFrom && !rangeTo) {
    rangeFrom = `${nowParts.year}-01-01`;
    rangeTo = `${nowParts.year}-12-31`;
  } else if (rangeFrom && !rangeTo) {
    rangeTo = today;
  } else if (!rangeFrom && rangeTo) {
    rangeFrom = `${rangeTo.slice(0, 4)}-01-01`;
  }

  if (!isValidDateOnly(rangeFrom) || !isValidDateOnly(rangeTo)) {
    throw new Error("invalid_date");
  }

  if (rangeFrom > rangeTo) throw new Error("invalid_range");

  const currentMonthKey = `${nowParts.year}-${pad2(nowParts.month)}`;
  const currentMonthStart = monthStart(currentMonthKey);
  const currentMonthEnd = monthEnd(currentMonthKey);
  const currentMonthOverlaps =
    currentMonthStart <= rangeTo && currentMonthEnd >= rangeFrom;

  const previousKey = previousMonthKey(currentMonthKey);
  const previousStart = monthStart(previousKey);
  const previousEnd = monthEnd(previousKey);

  const ytdStart = `${nowParts.year}-01-01`;
  const ytdEnd = today;
  const yearOverlaps = ytdStart <= rangeTo && ytdEnd >= rangeFrom;

  let loadFrom = rangeFrom;
  let loadTo = rangeTo;

  if (currentMonthOverlaps) {
    if (previousStart < loadFrom) loadFrom = previousStart;
    if (previousEnd > loadTo) loadTo = previousEnd;
  }

  if (yearOverlaps) {
    if (ytdStart < loadFrom) loadFrom = ytdStart;
    if (ytdEnd > loadTo) loadTo = ytdEnd;
  }

  const loaded = await loadShopTransactions({
    shopSlug,
    from: loadFrom,
    to: loadTo,
    vatRate,
  });

  const inRange = loaded.filter(
    (transaction) =>
      transaction.businessDate >= rangeFrom &&
      transaction.businessDate <= rangeTo,
  );

  const totals = summarizeSales(inRange);

  const monthKeys = monthsBetween(rangeFrom, rangeTo);
  const months = monthKeys.map((key) => {
    const keyStart = monthStart(key);
    const keyEnd = monthEnd(key);
    const bucket = inRange.filter(
      (transaction) =>
        transaction.businessDate >= keyStart &&
        transaction.businessDate <= keyEnd,
    );

    return {
      key,
      label: monthLabel(key),
      ...summarizeSales(bucket),
    };
  });

  let currentMonth = null;

  if (currentMonthOverlaps) {
    const currentMonthTx = loaded.filter(
      (transaction) =>
        transaction.businessDate >= currentMonthStart &&
        transaction.businessDate <= currentMonthEnd &&
        transaction.businessDate <= today,
    );
    const previousMonthTx = loaded.filter(
      (transaction) =>
        transaction.businessDate >= previousStart &&
        transaction.businessDate <= previousEnd,
    );

    currentMonth = {
      key: currentMonthKey,
      label: monthLabel(currentMonthKey),
      ...summarizeSales(currentMonthTx),
      previousMonth: {
        key: previousKey,
        label: monthLabel(previousKey),
        ...summarizeSales(previousMonthTx),
      },
    };
  }

  let yearToDate = null;

  if (yearOverlaps) {
    const ytdTx = loaded.filter(
      (transaction) =>
        transaction.businessDate >= ytdStart &&
        transaction.businessDate <= ytdEnd,
    );

    yearToDate = {
      from: ytdStart,
      to: ytdEnd,
      ...summarizeSales(ytdTx),
    };
  }

  return {
    range: {
      from: rangeFrom,
      to: rangeTo,
      label: getRangeLabel(rangeFrom, rangeTo),
    },
    totals,
    months,
    currentMonth,
    yearToDate,
    byChannel: summarizeByChannel(inRange),
    byProduct: summarizeByProduct(inRange),
  };
}
