import mongoose from "mongoose";

// Tracks failed POS PIN attempts per shop/user so the 4-digit unlock code
// cannot be enumerated. One document per `shopSlug:sub` key.
const posUnlockAttemptSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    failures: { type: Number, default: 0 },
    lastFailureAt: { type: Date, default: null },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true, collection: "posunlockattempts" },
);

const PosUnlockAttempt =
  mongoose.models.PosUnlockAttempt ||
  mongoose.model("PosUnlockAttempt", posUnlockAttemptSchema);

export default PosUnlockAttempt;
