import mongoose from "mongoose";

// Customer reviews for products. The collection is separate from the legacy
// template `adminreviews`/`productreviews` fixtures so demo documents can never
// leak into the storefront or vendor dashboard. Each review carries a
// denormalized product/shop snapshot so the vendor list and storefront can
// render without extra lookups.
export const PRODUCT_REVIEW_STATUSES = ["pending", "published", "hidden"];

const vendorReplySchema = new mongoose.Schema(
  {
    text: { type: String, default: "", maxlength: 1000 },
    byName: { type: String, default: "" },
    at: { type: Date, default: null },
  },
  { _id: false },
);

const productReviewSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, index: true },
    productSlug: { type: String, default: "" },
    productTitle: { type: String, default: "" },
    productImage: { type: String, default: "" },
    shopSlug: { type: String, required: true, index: true },
    customerSub: { type: String, required: true },
    customerName: { type: String, default: "" },
    customerAvatar: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: "", maxlength: 120 },
    comment: { type: String, required: true, maxlength: 2000 },
    status: {
      type: String,
      enum: PRODUCT_REVIEW_STATUSES,
      default: "pending",
      index: true,
    },
    verifiedPurchase: { type: Boolean, default: false },
    vendorReply: { type: vendorReplySchema, default: null },
  },
  { timestamps: true, collection: "shopreviews" },
);

// One review per customer per product. Updating an existing review is handled
// by the submit path, so the unique index prevents duplicate rows from races.
productReviewSchema.index({ productId: 1, customerSub: 1 }, { unique: true });

// Storefront summary/list and vendor list queries.
productReviewSchema.index({ productId: 1, status: 1, createdAt: -1 });
productReviewSchema.index({ shopSlug: 1, status: 1, createdAt: -1 });

const ProductReview =
  mongoose.models.ProductReview ||
  mongoose.model("ProductReview", productReviewSchema);

export default ProductReview;
