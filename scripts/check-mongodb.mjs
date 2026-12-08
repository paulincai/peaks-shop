import { createRequire } from "node:module";
import mongoose from "mongoose";

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error(
    "MONGODB_URI is required; configure it in secrets/secrets.json or the environment.",
  );
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const { db } = mongoose.connection;
  const result = await db.command({ ping: 1 });
  console.log(`MongoDB connected: ${db.databaseName} (ping: ${result.ok})`);
  await mongoose.disconnect();
} catch (error) {
  console.error(`MongoDB connection failed: ${error.message}`);
  process.exit(1);
}
