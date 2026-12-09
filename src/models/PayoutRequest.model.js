import mongoose from "mongoose";

// Seller payout requests awaiting (or having received) admin review. Rows are
// appended when a seller requests a withdrawal; the schema stays permissive and
// pins only the collection name.
const payoutRequestSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "payoutrequests" },
);

// The platform summary counts pending ("Processing") requests on every load.
payoutRequestSchema.index({ status: 1 });

const PayoutRequest =
  mongoose.models.PayoutRequest ||
  mongoose.model("PayoutRequest", payoutRequestSchema);

export default PayoutRequest;
