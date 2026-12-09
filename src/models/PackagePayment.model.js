import mongoose from "mongoose";

// Seller package (plan) subscription payments. Rows are appended when a seller
// pays for a package; the schema stays permissive and pins only the collection
// name.
const packagePaymentSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "packagepayments" },
);

const PackagePayment =
  mongoose.models.PackagePayment ||
  mongoose.model("PackagePayment", packagePaymentSchema);

export default PackagePayment;
