import mongoose from "mongoose";

const carouselSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "carousels" },
);

const Carousel =
  mongoose.models.Carousel || mongoose.model("Carousel", carouselSchema);

export default Carousel;
