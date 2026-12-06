import mongoose from "mongoose";

// Seeded from the template static data; category documents differ per demo
// (salon/store front/featured), so the schema stays loose.
const categorySchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "categories" },
);

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

export default Category;
