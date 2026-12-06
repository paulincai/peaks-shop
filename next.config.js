const { loadSecrets } = require("./scripts/load-secrets.cjs");

// Load committed-out secrets into process.env for build and runtime.
// Existing environment variables take precedence, so real platform
// configuration is never overwritten by the local secrets file.
loadSecrets();

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "ui-lib.com" }]
  }
};

module.exports = nextConfig;
