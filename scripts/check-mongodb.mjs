import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/peaks-shop";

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
