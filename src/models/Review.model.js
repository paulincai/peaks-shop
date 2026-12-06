import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "reviews" },
);

const Review = mongoose.models.Review || mongoose.model("Review", reviewSchema);

export default Review;
