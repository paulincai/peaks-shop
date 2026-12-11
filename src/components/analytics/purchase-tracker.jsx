"use client";

import { useEffect, useRef } from "react";

import { consumePendingPurchase, trackPurchase } from "lib/analytics/events";

export default function PurchaseTracker() {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;

    const params = new URLSearchParams(window.location.search);
    const status = params.get("redirect_status");
    if (status !== "succeeded") return;

    fired.current = true;

    const pending = consumePendingPurchase();
    if (!pending) return;

    trackPurchase({
      ...pending,
      transactionId: params.get("payment_intent") || undefined,
    });
  }, []);

  return null;
}
