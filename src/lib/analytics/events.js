import { hasAnalyticsConsent } from "lib/consent";

export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";

export const ANALYTICS_ENABLED =
  Boolean(GA_MEASUREMENT_ID) &&
  process.env.NEXT_PUBLIC_GA_DISABLED !== "true" &&
  process.env.NODE_ENV === "production";

export const ANALYTICS_CURRENCY = "AED";

const PENDING_PURCHASE_KEY = "peaks:pending-purchase";

const PRIVATE_PREFIXES = ["/admin", "/vendor", "/embed", "/api"];

const SENSITIVE_QUERY_KEY = /(client_secret|payment_intent|redirect_status)/i;

export const GA_INIT_SCRIPT = [
  "window.dataLayer=window.dataLayer||[];",
  "function gtag(){dataLayer.push(arguments);}",
  "window.gtag=gtag;",
  "gtag('js',new Date());",
  `gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:false});`,
].join("");

export function isPrivatePath(path) {
  const pathname = String(path || "/").split("?")[0];

  return PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isTrackablePath(path) {
  if (!ANALYTICS_ENABLED) return false;

  return !isPrivatePath(path);
}

function gtag(...args) {
  if (typeof window === "undefined") return;
  if (!isTrackablePath(window.location.pathname)) return;
  if (!hasAnalyticsConsent()) return;

  if (typeof window.gtag === "function") {
    window.gtag(...args);
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

function sanitizeUrl(url) {
  for (const key of Array.from(url.searchParams.keys())) {
    if (SENSITIVE_QUERY_KEY.test(key)) url.searchParams.delete(key);
  }

  return url;
}

function sumValue(items) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function toGaItem(entry, quantity = 1) {
  if (!entry) return null;

  const name = entry.title || entry.name || entry.slug;
  if (!name) return null;

  const variant = [entry.color, entry.size].filter(Boolean).join(" / ");
  const category = Array.isArray(entry.categories)
    ? entry.categories[0]
    : entry.categories;

  return {
    item_id: String(entry.id || entry.slug || name),
    item_name: String(name),
    item_brand: "Peaks Sports",
    ...(category ? { item_category: String(category) } : {}),
    ...(variant ? { item_variant: variant } : {}),
    price: Number(entry.price) || 0,
    quantity: Math.max(1, Math.trunc(Number(quantity)) || 1),
  };
}

export function trackPageView() {
  if (
    typeof window === "undefined" ||
    !isTrackablePath(window.location.pathname)
  ) {
    return;
  }

  const url = sanitizeUrl(new URL(window.location.href));

  gtag("event", "page_view", {
    page_path: `${url.pathname}${url.search}`,
    page_location: url.toString(),
    page_title: document.title,
  });
}

export function trackViewItem(product) {
  const item = toGaItem(product, 1);
  if (!item) return;

  gtag("event", "view_item", {
    currency: ANALYTICS_CURRENCY,
    value: item.price,
    items: [item],
  });
}

export function trackAddToCart(items) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return;

  gtag("event", "add_to_cart", {
    currency: ANALYTICS_CURRENCY,
    value: sumValue(list),
    items: list,
  });
}

export function trackRemoveFromCart(items) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return;

  gtag("event", "remove_from_cart", {
    currency: ANALYTICS_CURRENCY,
    value: sumValue(list),
    items: list,
  });
}

export function trackBeginCheckout(cart) {
  const items = (cart || [])
    .map((line) => toGaItem(line, line.qty))
    .filter(Boolean);
  if (!items.length) return;

  gtag("event", "begin_checkout", {
    currency: ANALYTICS_CURRENCY,
    value: sumValue(items),
    items,
  });
}

export function trackPurchase({ transactionId, items, value } = {}) {
  const list = (items || []).filter(Boolean);
  if (!list.length && !value) return;

  gtag("event", "purchase", {
    transaction_id: transactionId ? String(transactionId) : undefined,
    currency: ANALYTICS_CURRENCY,
    value: Number(value) || sumValue(list),
    items: list,
  });
}

export function stashPendingPurchase(cart) {
  if (typeof window === "undefined") return;

  const items = (cart || [])
    .map((line) => toGaItem(line, line.qty))
    .filter(Boolean);
  if (!items.length) return;

  try {
    window.sessionStorage.setItem(
      PENDING_PURCHASE_KEY,
      JSON.stringify({ items, value: sumValue(items) }),
    );
  } catch {
    // Session storage can be unavailable in private mode; tracking is optional.
  }
}

export function consumePendingPurchase() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(PENDING_PURCHASE_KEY);
    window.sessionStorage.removeItem(PENDING_PURCHASE_KEY);

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
