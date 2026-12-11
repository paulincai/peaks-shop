"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import {
  ANALYTICS_ENABLED,
  GA_MEASUREMENT_ID,
  isTrackablePath,
  trackPageView,
} from "lib/analytics/events";

export default function GoogleAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastPath = useRef(null);
  const query = searchParams?.toString() || "";

  useEffect(() => {
    const path = `${pathname}${query ? `?${query}` : ""}`;
    if (lastPath.current === path) return;

    lastPath.current = path;
    trackPageView();
  }, [pathname, query]);

  if (!ANALYTICS_ENABLED || !isTrackablePath(pathname)) return null;

  return (
    <Script
      id="ga-lib"
      src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
      strategy="afterInteractive"
    />
  );
}
