import mongoose from "mongoose";

const brandSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "brands" },
);

const Brand = mongoose.models.Brand || mongoose.model("Brand", brandSchema);

export default Brand;
