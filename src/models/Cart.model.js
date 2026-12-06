import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "carts" },
);

const Cart = mongoose.models.Cart || mongoose.model("Cart", cartSchema);

export default Cart;
