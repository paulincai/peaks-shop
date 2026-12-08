// The storefront home. It opens with a Peaks Sports hero and then lists the
// shop's products as a full catalogue area with no section headline.
import StoreHero from "../hero";
import StoreProducts from "../products";

export default function StoreHomePageView() {
  return (
    <div className="bg-white" id="home">
      <StoreHero />
      <StoreProducts />
    </div>
  );
}
