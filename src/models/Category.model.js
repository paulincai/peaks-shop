import mongoose from "mongoose";

// Seeded from the template static data; category documents differ per demo
// (salon/store front/featured), so the schema stays loose.
const categorySchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "categories" },
);

// Vendor-created categories are scoped to a shop; the seeded and platform-admin
// catalog has no `shopSlug`. This covers the per-shop list (filtered and sorted
// by name) that backs the vendor category pages.
categorySchema.index({ shopSlug: 1, name: 1 });

// Shop category slugs must be unique within a shop. The partial filter keeps the
// global (shop-less) catalog out of the constraint, matching Product.model.js.
// A shop slug is still allocated against the whole collection so it can never
// shadow a global slug that products may reference.
categorySchema.index(
  { shopSlug: 1, slug: 1 },
  { unique: true, partialFilterExpression: { shopSlug: { $type: "string" } } },
);

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

export default Category;
