import { notFound } from "next/navigation";

import { ReviewsPageView } from "pages-sections/vendor-dashboard/reviews/page-view";
import { listShopReviews } from "lib/product-reviews";
import { getShopBySlug } from "lib/shops";

export const metadata = {
  title: "Reviews - Vendor Dashboard",
};

export default async function Reviews({ params }) {
  const { shopSlug } = await params;
  const shop = await getShopBySlug(shopSlug);

  if (!shop) notFound();

  const { reviews, summary } = await listShopReviews(shopSlug);

  return (
    <ReviewsPageView shopSlug={shopSlug} reviews={reviews} summary={summary} />
  );
}
