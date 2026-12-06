import mongoose from "mongoose";

const productVariantSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "productvariants" },
);

const ProductVariant =
  mongoose.models.ProductVariant ||
  mongoose.model("ProductVariant", productVariantSchema);

export default ProductVariant;
