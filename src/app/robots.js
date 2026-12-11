import { SITE_URL } from "lib/seo/site";

export const dynamic = "force-dynamic";

// Keep crawlers on the public storefront. Account, checkout, vendor, admin,
// embed and API routes are either private or duplicate chrome and should never
// compete with the catalogue in search results.
const DISALLOW = [
  "/api/",
  "/admin",
  "/vendor",
  "/embed",
  "/cart",
  "/checkout",
  "/payment",
  "/checkout-alternative",
  "/profile",
  "/address",
  "/orders",
  "/payment-methods",
  "/support-tickets",
  "/wish-list",
  "/login",
  "/register",
  "/reset-password",
  "/mini-cart",
  "/mobile-categories",
  "/order-confirmation",
  "/products/search",
  "/sales-1",
  "/sales-2",
  "/fashion-3",
];

const AI_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "PerplexityBot",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/og"],
        disallow: DISALLOW,
      },
      ...AI_AGENTS.map((userAgent) => ({
        userAgent,
        allow: ["/", "/api/og"],
        disallow: DISALLOW,
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
