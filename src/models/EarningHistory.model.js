import mongoose from "mongoose";

// Platform commission ledger: one row per settled order line recording the
// platform's commission and the seller's net earning. Rows are appended when an
// order settles, so the schema stays permissive and pins only the collection
// name. A brand-new marketplace has an empty ledger and therefore zero
// commission, which is the correct state before the first sale.
const earningHistorySchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "earninghistory" },
);

// Read shop-scoped, newest first (vendor earning history); the compound index
// serves both the `shopSlug` filter and the `_id: -1` sort.
earningHistorySchema.index({ shopSlug: 1, _id: -1 });

const EarningHistory =
  mongoose.models.EarningHistory ||
  mongoose.model("EarningHistory", earningHistorySchema);

export default EarningHistory;
