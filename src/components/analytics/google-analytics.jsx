"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import useConsent from "hooks/useConsent";
import {
  ANALYTICS_ENABLED,
  GA_INIT_SCRIPT,
  GA_MEASUREMENT_ID,
  isTrackablePath,
  trackPageView,
} from "lib/analytics/events";

export default function GoogleAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { analytics: analyticsConsent } = useConsent();
  const lastPath = useRef(null);
  const query = searchParams?.toString() || "";

  useEffect(() => {
    if (!analyticsConsent) {
      lastPath.current = null;
      return;
    }

    const path = `${pathname}${query ? `?${query}` : ""}`;
    if (lastPath.current === path) return;

    lastPath.current = path;
    trackPageView();
  }, [pathname, query, analyticsConsent]);

  if (!ANALYTICS_ENABLED || !analyticsConsent || !isTrackablePath(pathname)) {
    return null;
  }

  return (
    <>
      <Script id="ga-init" strategy="afterInteractive">
        {GA_INIT_SCRIPT}
      </Script>
      <Script
        id="ga-lib"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
    </>
  );
}
