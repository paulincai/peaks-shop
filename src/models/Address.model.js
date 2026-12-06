import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "addresses" },
);

const Address =
  mongoose.models.Address || mongoose.model("Address", addressSchema);

export default Address;
