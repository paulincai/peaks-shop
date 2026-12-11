// Storefront SEO constants and URL helpers.
//
// The public site URL comes from NEXT_PUBLIC_SITE_URL when set (useful for
// previews and custom domains) and otherwise from the same validated APP_URL the
// auth callbacks and Stripe redirects use. Everything else is derived here so
// metadata, structured data, OG images and the sitemap cannot disagree.

import { getAppUrl } from "lib/auth/config";

function validateSiteUrl(value, label, { allowHttp = false } = {}) {
  let url;

  try {
    url = new URL(String(value || "").trim());
  } catch {
    throw new Error(`${label} must be a valid absolute URL`);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${label} must use http or https`);
  }

  if (
    !allowHttp &&
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error(`${label} must use https in production`);
  }

  return url.origin;
}

function resolveSiteUrl() {
  const explicit = String(process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  // Local production builds commonly keep APP_URL on localhost. Allow that for
  // the build phase only; request-time rendering still enforces HTTPS.
  const allowHttpDuringBuild =
    process.env.NEXT_PHASE === "phase-production-build";

  if (explicit) {
    return validateSiteUrl(explicit, "NEXT_PUBLIC_SITE_URL", {
      allowHttp: allowHttpDuringBuild,
    });
  }

  try {
    return validateSiteUrl(getAppUrl(), "APP_URL");
  } catch (error) {
    if (!allowHttpDuringBuild || !process.env.APP_URL) throw error;

    return validateSiteUrl(process.env.APP_URL, "APP_URL", {
      allowHttp: true,
    });
  }
}

export const SITE_URL = resolveSiteUrl();

export const SITE_NAME = "Peaks Sports";
export const STORE_NAME = "Peaks Sports Store";

export const SITE_TAGLINE = "Born in the mountains. Made for everywhere.";
export const SITE_DESCRIPTION =
  "Official Peaks Sports store. Shop trail-ready apparel and gear built in the wild landscapes of the UAE and made for the everyday.";

export const SITE_LOGO_PATH = "/peaks-logo-black.png";
export const SITE_LOGO_URL = `${SITE_URL}${SITE_LOGO_PATH}`;

export const CONTACT_EMAIL = "info@peakssports.com";
export const MAIN_SITE_URL = "https://www.peakssports.com";
export const SOCIAL_PROFILES = ["https://www.instagram.com/peaks_sports/"];

export const CURRENCY = "AED";
export const LOCALE = "en_AE";
export const LANGUAGE = "en";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_SIZE = { width: OG_WIDTH, height: OG_HEIGHT };

export function absoluteUrl(path = "/") {
  const value = String(path || "/");

  if (/^https?:\/\//i.test(value)) return value;

  return `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

export function productPath(slug) {
  return `/products/${encodeURIComponent(String(slug || ""))}`;
}

export function productUrl(slug) {
  return absoluteUrl(productPath(slug));
}

export function ogImagePath({ type = "home", slug, version } = {}) {
  const params = new URLSearchParams({ type });

  if (slug) params.set("slug", slug);
  if (version) params.set("v", String(version));

  return `/api/og?${params.toString()}`;
}

export function ogImageUrl(options) {
  return absoluteUrl(ogImagePath(options));
}
