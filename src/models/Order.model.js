import mongoose from "mongoose";

export const ORDER_STATUSES = ["pending", "paid", "failed", "canceled"];

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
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
    customer: {
      sub: { type: String, default: null },
      email: { type: String, default: null },
      name: { type: String, default: null },
    },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Supports the customer profile analytics aggregation, which matches orders by
// customer.sub and groups by status.
orderSchema.index({ "customer.sub": 1, status: 1 });

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
