const { loadSecrets } = require("./scripts/load-secrets.cjs");

// Load committed-out secrets into process.env for build and runtime.
// Existing environment variables take precedence, so real platform
// configuration is never overwritten by the local secrets file.
loadSecrets();

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "ui-lib.com" }]
  },
  // The vendor dashboard moved from flat /vendor/<page> routes to
  // /vendor/[shopSlug]/<page>. Redirect the old paths to /vendor, which resolves
  // the user's shop, so existing bookmarks and links do not 404.
  async redirects() {
    return [
      {
        source:
          "/vendor/:page(dashboard|earning-history|payout-requests|payout-settings|payouts|refund-request|reviews|shop-settings|site-settings|support-tickets|account-settings)",
        destination: "/vendor",
        permanent: false
      }
    ];
  }
};

module.exports = nextConfig;
