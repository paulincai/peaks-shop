import mongoose from "mongoose";

// Seeded from the template static data. Product documents vary between demos
// (individual shops embed different fields), so this schema is intentionally
// loose and pins only the collection name.
const productSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "products" },
);

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
