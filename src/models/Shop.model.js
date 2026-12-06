import mongoose from "mongoose";

import { SHOP_MEMBER_ROLES } from "lib/auth/roles";

const memberSchema = new mongoose.Schema(
  {
    sub: { type: String, required: true },
    role: {
      type: String,
      enum: Object.values(SHOP_MEMBER_ROLES),
      default: SHOP_MEMBER_ROLES.STAFF,
    },
  },
  { _id: false },
);

const shopSchema = new mongoose.Schema(
  {
    ownerSub: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    phone: { type: String, default: "" },
    category: { type: String, default: "" },
    description: { type: String, default: "" },
    address: { type: String, default: "" },
    coverPicture: { type: String, default: "" },
    profilePicture: { type: String, default: "" },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);

// A user is a member of any shop they own or were added to.
shopSchema.index({ "members.sub": 1, createdAt: 1 });
// Membership lookups also match on ownerSub and sort by createdAt (see
// getShopMembership), so keep the sort in the index.
shopSchema.index({ ownerSub: 1, createdAt: 1 });

const Shop = mongoose.models.Shop || mongoose.model("Shop", shopSchema);

export default Shop;
