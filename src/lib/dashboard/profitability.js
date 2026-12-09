import { includedVatAmount } from "lib/store-settings/shared";

/**
 * Profitability model for the vendor dashboard.
 *
 * Prices on the storefront already include VAT, so VAT is carved out of the
 * gross amount rather than added on top. Card payments (online or on the POS
 * terminal) incur a 3% processing fee; cash and "other" tenders do not. Shipped
 * website orders cost an average of AED 25 per package, split evenly across
 * every unit in that package; in-person POS sales are handed over and cost
 * nothing to ship. Product cost (COGS) is not tracked yet, so `profit` is the
 * contribution left after VAT, card fees, and shipping.
 */

export const CARD_FEE_RATE = 0.03;
export const SHIPPING_COST_PER_PACKAGE = 25;

function num(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

export function computeVat(gross, vatRate) {
  const amount = num(gross);

  if (amount <= 0) return 0;

  return includedVatAmount(amount, vatRate);
}

export function computeCardFee(gross, isCard) {
  return isCard ? num(gross) * CARD_FEE_RATE : 0;
}

// One package costs SHIPPING_COST_PER_PACKAGE in total; each unit in it bears
// its proportional share so two products split the AED 25 between them.
export function computeShippingShare(packageUnits, units) {
  const total = num(packageUnits);
  const share = num(units);

  if (total <= 0 || share <= 0) return 0;

  return (share / total) * SHIPPING_COST_PER_PACKAGE;
}

// Adds the derived money fields to a raw transaction. A transaction is
// `{ gross, units, isCard, shipping }`, all in AED major units.
export function priceTransaction(transaction, vatRate) {
  const gross = num(transaction?.gross);
  const vat = computeVat(gross, vatRate);
  const netRevenue = gross - vat;
  const cardFee = computeCardFee(gross, transaction?.isCard === true);
  const shipping = num(transaction?.shipping);

  return {
    ...transaction,
    gross,
    units: num(transaction?.units),
    vat,
    netRevenue,
    cardFee,
    shipping,
    profit: netRevenue - cardFee - shipping,
  };
}

const EMPTY_TOTALS = Object.freeze({
  gross: 0,
  vat: 0,
  netRevenue: 0,
  cardFees: 0,
  shipping: 0,
  profit: 0,
  units: 0,
  transactions: 0,
  margin: 0,
});

export function summarizeTransactions(transactions, { vatRate = 0 } = {}) {
  const totals = { ...EMPTY_TOTALS };

  for (const transaction of transactions || []) {
    const priced = priceTransaction(transaction, vatRate);

    totals.gross += priced.gross;
    totals.vat += priced.vat;
    totals.netRevenue += priced.netRevenue;
    totals.cardFees += priced.cardFee;
    totals.shipping += priced.shipping;
    totals.profit += priced.profit;
    totals.units += priced.units;
    totals.transactions += 1;
  }

  totals.margin = totals.netRevenue > 0 ? totals.profit / totals.netRevenue : 0;

  return totals;
}

export function percentChange(current, previous) {
  const now = num(current);
  const before = num(previous);

  // There is no meaningful percentage against a zero baseline. Saying "New"
  // avoids a misleading "+100%" (which also contradicted a loss arrow).
  if (before === 0) return now === 0 ? "0%" : "New";

  const change = ((now - before) / Math.abs(before)) * 100;
  const sign = change > 0 ? "+" : "";

  return `${sign}${change.toFixed(1)}%`;
}

export function isPositiveChange(current, previous) {
  return num(current) >= num(previous);
}
