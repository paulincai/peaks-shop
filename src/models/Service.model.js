import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "services" },
);

const Service =
  mongoose.models.Service || mongoose.model("Service", serviceSchema);

export default Service;
