import mongoose from "mongoose";

import { USER_ROLES, USER_TYPES } from "lib/auth/roles";

const userSchema = new mongoose.Schema(
  {
    sub: { type: String, required: true, unique: true, index: true },
    email: { type: String, default: "" },
    name: { type: String, default: "" },
    phone: { type: String, default: "" },
    country: { type: String, default: "" },
    city: { type: String, default: "" },
    dateOfBirth: { type: Date, default: null },
    avatar: { type: String, default: "" },
    cover: { type: String, default: "" },
    verified: { type: Boolean, default: false },
    role: {
      type: String,
      enum: USER_ROLES,
      default: USER_TYPES.CUSTOMER,
      index: true,
    },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
