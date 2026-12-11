"use client";

import { useEffect, useRef } from "react";

import { trackViewItem } from "lib/analytics/events";

export default function ProductViewTracker({ product }) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current || !product?.slug) return;

    fired.current = true;
    trackViewItem(product);
  }, [product]);

  return null;
}
