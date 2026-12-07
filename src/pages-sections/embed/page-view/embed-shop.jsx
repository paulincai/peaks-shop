import FlashSaleSection from "../flash-sale";

// Page view for the embedded shop home. The embedded experience is limited to
// the Flash Sale listing and the product view.
export default function EmbedShopPageView() {
  return <div className="bg-white">
      <FlashSaleSection />
    </div>;
}
