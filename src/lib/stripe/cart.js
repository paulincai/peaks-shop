/**
 * Shared helpers for turning the (client-side) cart into trusted values for a
 * Stripe PaymentIntent. Prices are supplied in major units (e.g. AED) and
 * converted to the smallest currency unit (fils) here, exactly once.
 */

const MAX_ITEMS = 100;
const MAX_TEXT_LENGTH = 250;

// Stripe enforces a per-currency minimum on PaymentIntents. For AED (the
// default currency) the minimum is 2.00, i.e. 200 fils (minor units). Shared
// by the checkout elements (client) and the payment-intent route (server) so
// the amount the form renders and the amount the server accepts cannot drift.
export const MINIMUM_PAYMENT_AMOUNT = 200;

export function normalizeCartItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) {
    return null;
  }

  const normalized = [];

  for (const item of items) {
    const id = String(item?.id ?? "")
      .trim()
      .slice(0, MAX_TEXT_LENGTH);
    const title = String(item?.title ?? "")
      .trim()
      .slice(0, MAX_TEXT_LENGTH);
    const color = String(item?.color ?? "")
      .trim()
      .slice(0, MAX_TEXT_LENGTH);
    const size = String(item?.size ?? "")
      .trim()
      .slice(0, MAX_TEXT_LENGTH);
    const price = Number(item?.price);
    const qty = Math.trunc(Number(item?.qty));

    if (!id || !title) return null;
    if (!Number.isFinite(price) || price <= 0) return null;
    if (!Number.isFinite(qty) || qty < 1 || qty > 999) return null;

    normalized.push({ id, title, price, qty, color, size });
  }

  return normalized;
}

export function toMinorUnits(amount) {
  return Math.round(Number(amount) * 100);
}

export function calculateCartAmount(items) {
  return items.reduce(
    (total, item) => total + toMinorUnits(item.price) * item.qty,
    0,
  );
}
