import mongoose from "mongoose";

// Refund requests are stored with the fields the dashboard table renders
// (orderNo, shopName, name, image, amount, status). The schema stays permissive
// so the shape can evolve without a migration.
const refundRequestSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "refundrequests" },
);

const RefundRequest =
  mongoose.models.RefundRequest ||
  mongoose.model("RefundRequest", refundRequestSchema);

export default RefundRequest;
