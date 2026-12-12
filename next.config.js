const { loadSecrets, readSecrets } = require("./scripts/load-secrets.cjs");

// Load committed-out secrets into process.env for build and runtime.
// Existing environment variables take precedence, so real platform
// configuration is never overwritten by the local secrets file.
loadSecrets();

// Local development must use the MONGODB_URI from secrets/secrets.json. Next.js
// loads .env* files before this config, so a stale .env.local override would
// otherwise point dev at a local database. Production keeps the platform env.
const secrets = readSecrets();
if (process.env.NODE_ENV === "development" && secrets?.MONGODB_URI) {
  process.env.MONGODB_URI = String(secrets.MONGODB_URI);
}

// Uploaded media is served from the configured CDN origin (S3_CDN_BASE_URL),
// so next/image must be allowed to optimize it. The list is baked into the
// build output, so S3_CDN_BASE_URL must be present at BUILD time; the config
// warns loudly when it is missing instead of silently dropping the host. The
// demo template host is retained for seeded products.
function remotePatterns() {
  const patterns = [{ protocol: "https", hostname: "ui-lib.com" }];

  const cdnUrl = process.env.S3_CDN_BASE_URL;

  if (!cdnUrl) {
    console.warn(
      "[next.config] S3_CDN_BASE_URL is not set at build time; uploaded CDN images will not be allowlisted for next/image.",
    );

    return patterns;
  }

  try {
    const { hostname, protocol } = new URL(cdnUrl);

    if (
      hostname &&
      !patterns.some((pattern) => pattern.hostname === hostname)
    ) {
      patterns.push({ protocol: protocol.replace(":", ""), hostname });
    }
  } catch {
    console.warn(
      "[next.config] S3_CDN_BASE_URL is not a valid URL; ignoring it.",
    );
  }

  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["nodemailer"],
  images: {
    remotePatterns: remotePatterns(),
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
        permanent: false,
      },
    ];
  },
};

module.exports = nextConfig;
