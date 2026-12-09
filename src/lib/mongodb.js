import dns from "node:dns";

import mongoose from "mongoose";

// A `mongodb+srv://` URI needs an SRV (type 33) lookup before the driver can
// find the cluster. Some local networks (mobile hotspots, restrictive routers)
// refuse to forward SRV queries, so the lookup fails with EBADRESP/ETIMEOUT and
// every DB-backed page throws, even though ordinary A records resolve fine.
// When that happens, retry once against public resolvers instead of forcing the
// user to rewrite (and later maintain) a non-SRV connection string.
const PUBLIC_DNS_SERVERS = ["1.1.1.1", "8.8.8.8"];
const SRV_RESOLUTION_ERRORS = new Set([
  "EBADRESP",
  "ENOTFOUND",
  "ESERVFAIL",
  "ETIMEOUT",
  "EAI_AGAIN",
]);

let publicDnsApplied = false;

function isSrvUri(uri) {
  return uri.startsWith("mongodb+srv://");
}

function connect(uri) {
  return mongoose.connect(uri, {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  });
}

async function connectWithDnsFallback(uri) {
  try {
    return await connect(uri);
  } catch (error) {
    if (
      publicDnsApplied ||
      !isSrvUri(uri) ||
      !SRV_RESOLUTION_ERRORS.has(error?.code)
    ) {
      throw error;
    }

    dns.setServers(PUBLIC_DNS_SERVERS);
    publicDnsApplied = true;

    return connect(uri);
  }
}

// The connection string is owned by secrets/secrets.json (loaded by
// next.config.js) or the process environment. There is deliberately no local
// fallback: silently connecting to a local database would hide configuration
// mistakes and write to the wrong data.
function getMongoUri() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is required; configure it in secrets/secrets.json or the environment.",
    );
  }

  return uri;
}

const globalWithMongoose = globalThis;

if (!globalWithMongoose._mongoose) {
  globalWithMongoose._mongoose = { conn: null, promise: null };
}

const cached = globalWithMongoose._mongoose;

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = connectWithDnsFallback(getMongoUri()).then(
      (mongooseInstance) => mongooseInstance,
    );
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectDB;
