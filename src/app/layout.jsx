import "overlayscrollbars/overlayscrollbars.css";

import { Suspense } from "react";
import Script from "next/script";

// ANALYTICS
import GoogleAnalytics from "components/analytics/google-analytics";
import { ANALYTICS_ENABLED, GA_INIT_SCRIPT } from "lib/analytics/events";

// SEO / STRUCTURED DATA
import JsonLd from "components/seo/json-ld";
import {
  LOCALE,
  OG_HEIGHT,
  OG_WIDTH,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  ogImageUrl,
} from "lib/seo/site";
import {
  buildGraph,
  buildOrganizationNode,
  buildWebsiteNode,
} from "lib/seo/structured-data";

// SLICK CAROUSEL CSS
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

// PEAKS SPORTS BRAND TYPOGRAPHY
import "styles/peaks-brand.css";

// THEME PROVIDER
import ThemeProvider from "theme/theme-provider";

// PRODUCT CART PROVIDER
import CartProvider from "contexts/CartContext";

// SITE SETTINGS PROVIDER
import SettingsProvider from "contexts/SettingContext";

// GLOBAL CUSTOM COMPONENTS
import RTL from "components/rtl";
import ProgressBar from "components/progress";

// IMPORT i18n SUPPORT FILE
import "i18n";

const siteTitle = `${SITE_NAME} Store — Official Apparel & Gear`;
const defaultShareImage = {
  url: ogImageUrl({ type: "home" }),
  width: OG_WIDTH,
  height: OG_HEIGHT,
  alt: `${SITE_NAME} Store — ${SITE_TAGLINE}`,
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: siteTitle,
    template: `%s | ${SITE_NAME} Store`,
  },
  description: SITE_DESCRIPTION,
  applicationName: `${SITE_NAME} Store`,
  authors: [{ name: SITE_NAME, url: "https://www.peakssports.com" }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "shopping",
  classification: "Sportswear",
  keywords: [
    "Peaks Sports",
    "Peaks Sports store",
    "trail running apparel",
    "mountain running gear",
    "UAE sportswear",
    "G.O.A.T. off-trail",
    "running t-shirts",
    "official Peaks Sports",
  ],
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: LOCALE,
    siteName: `${SITE_NAME} Store`,
    title: siteTitle,
    description: SITE_DESCRIPTION,
    images: [defaultShareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: SITE_DESCRIPTION,
    images: [defaultShareImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07131C",
  colorScheme: "light",
};

const siteJsonLd = buildGraph([buildOrganizationNode(), buildWebsiteNode()]);

export default function RootLayout({ children, modal }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body id="body">
        {ANALYTICS_ENABLED ? (
          <Script id="ga-init" strategy="beforeInteractive">
            {GA_INIT_SCRIPT}
          </Script>
        ) : null}
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
        <JsonLd id="site-jsonld" data={siteJsonLd} />
        <CartProvider>
          <SettingsProvider>
            <ThemeProvider>
              <ProgressBar />
              <RTL>
                {modal}
                {children}
              </RTL>
            </ThemeProvider>
          </SettingsProvider>
        </CartProvider>
      </body>
    </html>
  );
}
