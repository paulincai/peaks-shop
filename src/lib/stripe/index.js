import Stripe from "stripe";

// API version pinned by stripe@23. Bump this together with the `stripe`
// dependency so the SDK types and the wire format stay in sync.
export const STRIPE_API_VERSION = "2026-11-18.endive";

export const DEFAULT_STRIPE_CURRENCY = "aed";

let stripeClient = null;

/**
 * Lazily create (and cache) the server-side Stripe client. Throws when the
 * secret key is missing so callers can return a clear configuration error
 * instead of sending an unauthenticated request to Stripe.
 */
export function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(secretKey, { apiVersion: STRIPE_API_VERSION });
  }

  return stripeClient;
}

export function getStripeCurrency() {
  return (
    process.env.NEXT_PUBLIC_STRIPE_CURRENCY || DEFAULT_STRIPE_CURRENCY
  ).toLowerCase();
}

export default getStripe;
