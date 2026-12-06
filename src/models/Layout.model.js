import mongoose from "mongoose";

// Full store configuration (footer, topbar, header, mobile navigation) seeded as
// the single "store" document.
const layoutSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "layouts" },
);

const Layout = mongoose.models.Layout || mongoose.model("Layout", layoutSchema);

export default Layout;
