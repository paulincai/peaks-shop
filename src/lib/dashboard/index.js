import connectDB from "lib/mongodb";
import { num, round2 } from "lib/numbers";
import { totalStock } from "lib/products/availability";
import {
  addDays,
  buildOnlineTransactions,
  buildPosTransactions,
  businessParts,
  startOfBusinessDay,
  startOfBusinessMonth,
  startOfBusinessYear,
  startOfPreviousBusinessMonth,
  weekdayFormatter,
} from "lib/reports/sales";
import { getStoreSettings } from "lib/store-settings";
import Order from "models/Order.model";
import Product from "models/Product.model";
import Sale from "models/Sale.model";

import {
  CARD_FEE_RATE,
  isPositiveChange,
  percentChange,
  SHIPPING_COST_PER_PACKAGE,
  summarizeTransactions,
} from "./profitability";

/**
 * Real-data feeds for the vendor dashboard. Both sale sources count:
 *
 * - `Sale` (POS) is already scoped by `shopSlug`.
 * - `Order` (online) has no shop scope, so lines are attributed to this shop by
 *   the snapshotted `item.shopSlug` (falling back to the shop's product ids for
 *   legacy rows). Orders containing another shop's products only contribute
 *   this shop's lines, and the per-package shipping cost is split pro-rata so
 *   the AED 25 is never double-counted.
 *
 * Only `paid` transactions drive the money metrics. Pending/failed/canceled
 * records are ignored so profitability reflects money actually collected.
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

function inRange(transaction, from, to) {
  const time = new Date(transaction.occurredAt).getTime();

  if (!Number.isFinite(time)) return false;

  return time >= from.getTime() && (!to || time < to.getTime());
}

function makeCard({
  id,
  title,
  current,
  previous,
  money = false,
  color = "info.main",
}) {
  const up = isPositiveChange(current, previous);

  return {
    id,
    title,
    amount1: money ? round2(current) : current,
    amount2: money ? round2(previous) : previous,
    money,
    percentage: percentChange(current, previous),
    status: up ? "up" : "down",
    color: up ? color : "error.main",
  };
}

function emptyDashboard() {
  return {
    cards: [
      makeCard({ id: 1, title: "Orders", current: 0, previous: 0 }),
      makeCard({ id: 2, title: "Sold Items", current: 0, previous: 0 }),
      makeCard({
        id: 3,
        title: "Gross Sales",
        current: 0,
        previous: 0,
        money: true,
      }),
      makeCard({
        id: 4,
        title: "Net Profit",
        current: 0,
        previous: 0,
        money: true,
      }),
    ],
    today: { transactions: 0, gross: 0 },
    weekly: {
      categories: [],
      sales: [],
      profit: [],
      orders: [],
      totals: {
        gross: 0,
        profit: 0,
        transactions: 0,
        margin: 0,
        grossChange: "0%",
        profitChange: "0%",
        ordersChange: "0%",
      },
    },
    analytics: {
      categories: MONTHS,
      sales: Array(12).fill(0),
      profit: Array(12).fill(0),
    },
    profitability: {
      gross: 0,
      vat: 0,
      netRevenue: 0,
      cardFees: 0,
      shipping: 0,
      profit: 0,
      margin: 0,
      vatRate: 0,
      cardFeeRate: CARD_FEE_RATE,
      shippingPerPackage: SHIPPING_COST_PER_PACKAGE,
    },
    recentPurchases: [],
    stockOutProducts: [],
  };
}

export async function getVendorDashboard(shopSlug) {
  if (!shopSlug) return emptyDashboard();

  await connectDB();

  const settings = await getStoreSettings();
  const vatRate = num(settings?.vatRate);

  const now = new Date();
  const nowParts = businessParts(now);
  const yearStart = startOfBusinessYear(now);
  const lastMonthStart = startOfPreviousBusinessMonth(now);
  const rangeStart = new Date(
    Math.min(yearStart.getTime(), lastMonthStart.getTime()),
  );

  const [sales, products] = await Promise.all([
    Sale.find({ shopSlug, status: "paid", createdAt: { $gte: rangeStart } })
      .select("items chargeMethod amount subtotal createdAt")
      .lean(),
    Product.find({ shopSlug }).select("name price stock sizes").lean(),
  ]);

  const shopProductIds = products.map((product) => String(product._id));
  const shopProductIdSet = new Set(shopProductIds);

  // Narrow the order read to this shop's products before any in-memory work so
  // one vendor's dashboard never scans every marketplace order.
  const orders = await Order.find({
    status: "paid",
    $and: [
      {
        $or: [
          { "items.shopSlug": shopSlug },
          { "items.productId": { $in: shopProductIds } },
        ],
      },
      {
        $or: [
          { paidAt: { $gte: rangeStart } },
          { paidAt: null, createdAt: { $gte: rangeStart } },
        ],
      },
    ],
  })
    .select("items currency amount createdAt paidAt")
    .lean();

  const transactions = [
    ...buildPosTransactions(sales, vatRate),
    ...buildOnlineTransactions(orders, {
      shopSlug,
      shopProductIds: shopProductIdSet,
      vatRate,
    }),
  ].sort(
    (a, b) =>
      new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );

  const thisMonthStart = startOfBusinessMonth(now);
  const thisWeekStart = addDays(startOfBusinessDay(now), -6);
  const previousWeekStart = addDays(thisWeekStart, -7);
  const todayStart = startOfBusinessDay(now);

  const thisMonth = transactions.filter((tx) => inRange(tx, thisMonthStart));
  const previousMonth = transactions.filter((tx) =>
    inRange(tx, lastMonthStart, thisMonthStart),
  );
  const today = transactions.filter((tx) => inRange(tx, todayStart));
  const thisWeek = transactions.filter((tx) => inRange(tx, thisWeekStart));
  const previousWeek = transactions.filter((tx) =>
    inRange(tx, previousWeekStart, thisWeekStart),
  );

  const current = summarizeTransactions(thisMonth, { vatRate });
  const previous = summarizeTransactions(previousMonth, { vatRate });
  const todayTotals = summarizeTransactions(today, { vatRate });
  const weekTotals = summarizeTransactions(thisWeek, { vatRate });
  const previousWeekTotals = summarizeTransactions(previousWeek, { vatRate });

  const cards = [
    makeCard({
      id: 1,
      title: "Orders",
      current: current.transactions,
      previous: previous.transactions,
      color: "info.main",
    }),
    makeCard({
      id: 2,
      title: "Sold Items",
      current: current.units,
      previous: previous.units,
      color: "warning.main",
    }),
    makeCard({
      id: 3,
      title: "Gross Sales",
      current: current.gross,
      previous: previous.gross,
      money: true,
      color: "success.main",
    }),
    makeCard({
      id: 4,
      title: "Net Profit",
      current: current.profit,
      previous: previous.profit,
      money: true,
      color: "primary.main",
    }),
  ];

  const weeklyCategories = [];
  const weeklySales = [];
  const weeklyProfit = [];
  const weeklyOrders = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayStart = addDays(startOfBusinessDay(now), -offset);
    const dayEnd = addDays(dayStart, 1);
    const dayTotals = summarizeTransactions(
      transactions.filter((tx) => inRange(tx, dayStart, dayEnd)),
      { vatRate },
    );

    weeklyCategories.push(weekdayFormatter.format(dayStart));
    weeklySales.push(round2(dayTotals.gross));
    weeklyProfit.push(round2(dayTotals.profit));
    weeklyOrders.push(dayTotals.transactions);
  }

  const monthlySales = Array(12).fill(0);
  const monthlyProfit = Array(12).fill(0);

  for (const transaction of transactions) {
    const date = new Date(transaction.occurredAt);

    if (!Number.isFinite(date.getTime())) continue;

    const parts = businessParts(date);

    if (parts.year !== nowParts.year) continue;

    monthlySales[parts.month - 1] += transaction.gross;
    monthlyProfit[parts.month - 1] += transaction.profit;
  }

  const recentPurchases = transactions.slice(0, 6).map((transaction) => ({
    id: `#${transaction.id.slice(-8).toUpperCase()}`,
    product:
      transaction.itemCount > 1
        ? `${transaction.product} +${transaction.itemCount - 1}`
        : transaction.product,
    payment: "Paid",
    amount: round2(transaction.gross),
  }));

  const stockOutProducts = products
    .map((product) => ({
      name: product.name || "Untitled product",
      price: num(product.price),
      available: totalStock(product),
    }))
    .filter((product) => product.available <= 0)
    .slice(0, 6)
    .map((product) => ({
      product: product.name,
      stock: "00",
      amount: round2(product.price),
    }));

  return {
    cards,
    today: {
      transactions: todayTotals.transactions,
      gross: round2(todayTotals.gross),
    },
    weekly: {
      categories: weeklyCategories,
      sales: weeklySales,
      profit: weeklyProfit,
      orders: weeklyOrders,
      totals: {
        gross: round2(weekTotals.gross),
        profit: round2(weekTotals.profit),
        transactions: weekTotals.transactions,
        margin: weekTotals.margin,
        grossChange: percentChange(weekTotals.gross, previousWeekTotals.gross),
        profitChange: percentChange(
          weekTotals.profit,
          previousWeekTotals.profit,
        ),
        ordersChange: percentChange(
          weekTotals.transactions,
          previousWeekTotals.transactions,
        ),
      },
    },
    analytics: {
      categories: MONTHS,
      sales: monthlySales.map(round2),
      profit: monthlyProfit.map(round2),
    },
    profitability: {
      gross: round2(current.gross),
      vat: round2(current.vat),
      netRevenue: round2(current.netRevenue),
      cardFees: round2(current.cardFees),
      shipping: round2(current.shipping),
      profit: round2(current.profit),
      margin: current.margin,
      vatRate,
      cardFeeRate: CARD_FEE_RATE,
      shippingPerPackage: SHIPPING_COST_PER_PACKAGE,
    },
    recentPurchases,
    stockOutProducts,
  };
}
