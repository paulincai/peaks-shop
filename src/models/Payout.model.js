import mongoose from "mongoose";

// Completed seller payouts (money actually transferred out of the platform).
// Rows are appended by the payout settlement path; the schema stays permissive
// and pins only the collection name.
const payoutSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "payouts" },
);

// Read shop-scoped, newest first (vendor payouts); the compound index serves
// both the `shopSlug` filter and the `_id: -1` sort.
payoutSchema.index({ shopSlug: 1, _id: -1 });

const Payout = mongoose.models.Payout || mongoose.model("Payout", payoutSchema);

export default Payout;
