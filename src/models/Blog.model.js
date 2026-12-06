import mongoose from "mongoose";

const blogSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "blogs" },
);

const Blog = mongoose.models.Blog || mongoose.model("Blog", blogSchema);

export default Blog;
