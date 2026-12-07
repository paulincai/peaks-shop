// Shared helpers for the destructive database CLI scripts (seed.mjs and
// purge-demo-data.mjs). Keeping the connection, remote-safety, argument, and
// demo-collection definitions in one place stops the two scripts from drifting
// apart, which matters because both delete documents.

import dns from "node:dns";

export const FALLBACK_URI = "mongodb://127.0.0.1:27017/bazaar";
export const PUBLIC_DNS = ["8.8.8.8", "1.1.1.1"];
export const LOCAL_HOSTS = new Set([
  "127.0.0.1",
  "localhost",
  "::1",
  "0.0.0.0",
]);

// The only shop a reseed/purge keeps; the template's static data has no
// `peaks-sports`, so seeded shops/products are expected to be empty.
export const DEFAULT_KEEP_SHOP_SLUG = "peaks-sports";

// Demo transactional/support/catalog-support collections. The purge clears them
// and the seed excludes them, so a future reseed cannot recreate demo data.
// `users` is deliberately NOT listed here: the purge preserves real users, while
// the seed additionally excludes demo users (see seed.mjs).
export const DEMO_COLLECTIONS = [
  "relatedproducts",
  "frequentlybought",
  "productvariants",
  "orders",
  "adminorders",
  "carts",
  "addresses",
  "tickets",
  "messages",
  "reviews",
  "adminreviews",
  "productreviews",
  "payouts",
  "payoutrequests",
  "vendorpayoutrequests",
  "earninghistory",
  "packagepayments",
  "refundrequests",
  "platformsummary",
  "sellers",
  "customers",
  "dashboardcards",
  "recentpurchases",
  "stockoutproducts",
  "adminproducts",
];

// Collections that record money movement. The purge only clears these when the
// operator passes an explicit --confirm-financial acknowledgement.
export const FINANCIAL_COLLECTIONS = new Set([
  "orders",
  "adminorders",
  "payouts",
  "payoutrequests",
  "vendorpayoutrequests",
  "earninghistory",
  "packagepayments",
  "refundrequests",
  "platformsummary",
]);

export function parseArgs(argv) {
  const flags = new Set();
  const options = {};
  for (const arg of argv) {
    if (arg.startsWith("--")) {
      const [key, value] = arg.slice(2).split("=");
      if (value === undefined) flags.add(key);
      else options[key] = value;
    }
  }
  return { flags, options };
}

// Keep backup filenames filesystem-safe: a collection name is database-controlled
// and could otherwise contain path separators or `..`.
export function safeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function hostWithoutPort(hostPort) {
  const ipv6 = hostPort.match(/^\[([^\]]+)\]/);
  if (ipv6) return ipv6[1];
  return hostPort.split(":")[0];
}

// Extract the host list from a MongoDB connection string without `new URL()`,
// which throws on valid seedlists (comma-separated hosts). Never throws.
export function parseUriHosts(uri) {
  const withoutScheme = String(uri).replace(/^mongodb(\+srv)?:\/\//, "");
  const [authority] = withoutScheme.split("/");
  const stripped = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;
  return stripped.split(",").map(hostWithoutPort).filter(Boolean);
}

// Describe a connection string for logging and for the remote-safety check. The
// result fails closed: a URI whose hosts cannot be determined is treated as
// non-local, so --allow-remote is still required.
export function describeUri(uri) {
  const withoutScheme = String(uri).replace(/^mongodb(\+srv)?:\/\//, "");
  const [authority, ...rest] = withoutScheme.split("/");
  const strippedAuthority = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;
  const path = rest.length ? `/${rest.join("/")}`.split("?")[0] : "";
  const hosts = parseUriHosts(uri);
  const isLocal =
    hosts.length > 0 && hosts.every((host) => LOCAL_HOSTS.has(host));
  return { hosts, isLocal, display: `${strippedAuthority}${path}` };
}

export async function connectWithSrvRetry(mongoose, uri) {
  try {
    return await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 });
  } catch (error) {
    // Some resolvers answer Atlas `mongodb+srv` SRV lookups with a response
    // c-ares rejects (EBADRESP). Retry once through public resolvers.
    const srvIssue =
      uri.startsWith("mongodb+srv") &&
      /querySrv|EBADRESP|SRV|ENOTFOUND|ETIMEOUT|ESERVFAIL/i.test(error.message);
    if (!srvIssue) throw error;
    dns.setServers(PUBLIC_DNS);
    console.warn(
      `[db] SRV lookup failed (${error.message}); retrying via ${PUBLIC_DNS.join(", ")}`,
    );
    return mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  }
}
