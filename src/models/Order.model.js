import mongoose from "mongoose";

export const ORDER_STATUSES = ["pending", "paid", "failed", "canceled"];

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    title: { type: String, required: true },
    // Snapshot of the shop and pre-discount shelf price at purchase time so
    // discounts remain reconstructible even if the product changes or is
    // deleted. Older orders may have these blank (see backfill script).
    shopSlug: { type: String, default: "" },
    listPrice: { type: Number, default: null },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    // Which variant line was purchased. Required to decrement the right size at
    // webhook time; empty for products sold without sizes.
    color: { type: String, default: "" },
    size: { type: String, default: "" },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    paymentIntentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "pending",
      index: true,
    },
    currency: { type: String, required: true },
    amount: { type: Number, required: true },
    items: { type: [orderItemSchema], default: [] },
    // Guards the per-size stock decrement against Stripe retrying the same
    // `payment_intent.succeeded` delivery (the Order schema is strict, so this
    // must be declared or the flag is silently dropped on $set).
    stockDecremented: { type: Boolean, default: false },
    customer: {
      sub: { type: String, default: null },
      email: { type: String, default: null },
      name: { type: String, default: null },
    },
    paidAt: { type: Date, default: null },
    confirmationEmailSentAt: { type: Date, default: null },
    confirmationEmailClaimedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Supports the customer profile analytics aggregation, which matches orders by
// customer.sub and groups by status.
orderSchema.index({ "customer.sub": 1, status: 1 });

// Vendor dashboard: paid orders that contain a shop's products within a date
// window. `items.productId` is multikey, so keep the equality fields first and
// the paid-at range last.
orderSchema.index({ status: 1, "items.productId": 1, paidAt: -1 });

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
