"use client";

import { useSearchParams } from "next/navigation";

// Maps Stripe's redirect status (or our in-app payment intent) to copy.
const STATUS_MESSAGES = {
  succeeded: "Your payment was successful.",
  processing:
    "Your payment is processing. We will email you once it completes.",
  requires_payment_method: "Your payment was not successful. Please try again.",
};

export default function PaymentStatus() {
  const searchParams = useSearchParams();
  const status = searchParams.get("redirect_status");

  if (status && STATUS_MESSAGES[status]) {
    return <p>{STATUS_MESSAGES[status]}</p>;
  }

  if (searchParams.get("payment_intent")) {
    return <p>{STATUS_MESSAGES.succeeded}</p>;
  }

  return null;
}
