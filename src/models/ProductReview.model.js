import mongoose from "mongoose";

// Product reviews are stored with a denormalized snapshot of the reviewed
// product (title, thumbnail, and the owning shop) so a review can be scoped to
// the shop that owns the product without a second lookup. The schema stays
// permissive so that snapshot can evolve without a migration. The collection
// keeps its legacy dashboard name, `adminreviews`.
const productReviewSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "adminreviews" },
);

// The vendor dashboard scopes reviews by the reviewed product's shop snapshot
// and orders newest first, so index that path together with `_id`.
productReviewSchema.index({ "product.shop.slug": 1, _id: -1 });

const ProductReview =
  mongoose.models.ProductReview ||
  mongoose.model("ProductReview", productReviewSchema);

export default ProductReview;
