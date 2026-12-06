import mongoose from "mongoose";

// One document per navigation surface (navbar, category menus, mega menu),
// stored as { type, items }.
const navigationSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "navigations" },
);

const Navigation =
  mongoose.models.Navigation || mongoose.model("Navigation", navigationSchema);

export default Navigation;
