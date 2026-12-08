import StoreHomePageView from "pages-sections/store/page-view";

// The catalogue is read from MongoDB, so the home page must not be prerendered
// against seed data at build time.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Peaks Sports Store",
  description:
    "Born in the mountains. Made for everywhere. Shop official Peaks Sports apparel and gear.",
};

export default function StoreHomePage() {
  return <StoreHomePageView />;
}
