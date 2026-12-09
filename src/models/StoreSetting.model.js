import mongoose from "mongoose";

// Storefront-wide settings edited from the vendor site settings page. A single
// document (key "default") is upserted so every read sees the same values and
// checkout never has to guess which record is authoritative.
const storeSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true, index: true },
    localDeliveryDays: { type: Number, default: 2, min: 0, max: 60 },
    nationalDeliveryDays: { type: Number, default: 5, min: 0, max: 120 },
    vatRate: { type: Number, default: 5, min: 0, max: 100 },
    shippingCharge: { type: Number, default: 0, min: 0 },
    posLockEnabled: { type: Boolean, default: false },
    posPinHash: { type: String, default: "" },
    posPinVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const StoreSetting =
  mongoose.models.StoreSetting ||
  mongoose.model("StoreSetting", storeSettingSchema);

export default StoreSetting;
