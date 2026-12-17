import mongoose from "mongoose";

export const SALE_STATUSES = ["pending", "paid", "canceled"];
export const SALE_CHANNELS = ["pos"];
export const SALE_CHARGE_METHODS = ["cash", "card", "other"];

// One sold line. Mirrors Order.items so the online and in-person sale records
// read the same way: `unitPrice` is stored in major units (AED) exactly like
// Order.items.price, while the Sale total below is minor units (fils).
const saleItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    title: { type: String, required: true },
    sku: { type: String, default: "" },
    // Pre-discount shelf price snapshot; null for legacy rows (see backfill).
    listPrice: { type: Number, default: null },
    unitPrice: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    color: { type: String, default: "" },
    size: { type: String, default: "" },
  },
  { _id: false },
);

// In-person sale. Scoped by `shopSlug` to match Product/Shop conventions rather
// than carrying a Shop reference. The schema is intentionally strict (the
// default): every field is declared so a `$set` can never silently drop one,
// the lesson documented in Order.model.js.
const saleSchema = new mongoose.Schema(
  {
    shopSlug: { type: String, required: true, index: true },
    // The vendor who rang the sale up, snapshotted at sale time.
    staffSub: { type: String, required: true },
    staffName: { type: String, default: "" },
    status: {
      type: String,
      enum: SALE_STATUSES,
      default: "paid",
      index: true,
    },
    channel: { type: String, enum: SALE_CHANNELS, default: "pos" },
    chargeMethod: {
      type: String,
      enum: SALE_CHARGE_METHODS,
      required: true,
    },
    currency: { type: String, required: true },
    // Minor units (fils), matching the Stripe amount for card sales.
    amount: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    items: { type: [saleItemSchema], default: [] },
    customerEmail: { type: String, default: "" },
    // Set only for card sales. The partial index below ignores the null that
    // cash/other sales carry, so it stays unique without colliding on null.
    stripePaymentIntentId: { type: String, default: null },
    // Guards the strict stock discharge from double-applying (mirrors Order).
    stockDecremented: { type: Boolean, default: false },
    createdBySub: { type: String, default: "" },
    finalizedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// The sales history reads one shop newest first.
saleSchema.index({ shopSlug: 1, createdAt: -1 });

// A card sale is finalized from exactly one PaymentIntent. Partial (not sparse)
// so the cash/other null default is excluded from the constraint entirely.
saleSchema.index(
  { stripePaymentIntentId: 1 },
  {
    unique: true,
    partialFilterExpression: { stripePaymentIntentId: { $type: "string" } },
  },
);

const Sale = mongoose.models.Sale || mongoose.model("Sale", saleSchema);

export default Sale;
