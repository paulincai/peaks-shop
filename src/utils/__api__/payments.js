import { cache } from "react";

// Saved payment methods are not persisted yet: checkout charges through Stripe
// PaymentIntents and stores no reusable card, so there is nothing to list. The
// readers stay in place so /payment-methods and /embed/payment-methods render an
// empty state instead of the template's demo cards.
export const getPayments = cache(async (page = 0) => {
  return { payments: [], totalPages: 0, page: 1 };
});

export const getPayment = cache(async () => null);

export default {
  getPayment,
  getPayments
};
