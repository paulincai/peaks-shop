"use client";

import { useEffect, useRef } from "react";

import useCart from "hooks/useCart";
import { trackBeginCheckout } from "lib/analytics/events";

export default function BeginCheckoutTracker() {
  const { state } = useCart();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current || !state.cart.length) return;

    fired.current = true;
    trackBeginCheckout(state.cart);
  }, [state.cart]);

  return null;
}
