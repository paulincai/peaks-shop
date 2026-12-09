import mongoose from "mongoose";

// Seeded from the template static data. Product documents vary between demos
// (individual shops embed different fields), so this schema is intentionally
// loose and pins only the collection name.
const productSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "products" },
);

// Vendor-created products are scoped to a shop and only need a slug that is
// unique within that shop. The partial filter keeps legacy demo documents,
// which have no top-level `shopSlug`, out of the constraint.
productSchema.index(
  { shopSlug: 1, slug: 1 },
  { unique: true, partialFilterExpression: { shopSlug: { $type: "string" } } },
);

// The vendor product list reads one shop's products newest first; this covers
// both the shop filter and the createdAt sort.
productSchema.index({ shopSlug: 1, createdAt: -1 });

// The admin product list reads every shop's products newest first, so it needs
// an unconstrained createdAt index.
productSchema.index({ createdAt: -1 });

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
