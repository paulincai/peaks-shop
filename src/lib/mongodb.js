import dns from "node:dns";

import mongoose from "mongoose";

const FALLBACK_URI = "mongodb://127.0.0.1:27017/bazaar";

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

// Production must configure MONGODB_URI explicitly; falling back to a local
// default there would silently connect to (and write into) the wrong database.
function getMongoUri() {
  const uri = process.env.MONGODB_URI;

  if (uri) return uri;

  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is required in production");
  }

  return FALLBACK_URI;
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
