import mongoose from "mongoose";

// Named, read-only API keys that let a shop's data be pulled by external
// consumers (the Touriel Sports Actuals integration). Only a SHA-256 hash of
// the token is stored; the plaintext is shown once at creation time.
const apiKeySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shopSlug: { type: String, required: true, index: true },
    // First 8 characters of the token body, shown in the dashboard to identify
    // a key without revealing the secret.
    prefix: { type: String, required: true },
    keyHash: { type: String, required: true, unique: true, index: true },
    scopes: {
      type: [String],
      default: () => ["read:sales", "read:inventory"],
    },
    createdBySub: { type: String, default: "" },
    createdByName: { type: String, default: "" },
    lastUsedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

apiKeySchema.index({ shopSlug: 1, revokedAt: 1 });

const ApiKey = mongoose.models.ApiKey || mongoose.model("ApiKey", apiKeySchema);

export default ApiKey;
