import mongoose from "mongoose";

const FALLBACK_URI = "mongodb://127.0.0.1:27017/bazaar";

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
    cached.promise = mongoose
      .connect(getMongoUri(), {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((mongooseInstance) => mongooseInstance);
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
