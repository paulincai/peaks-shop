import { cache } from "react";
import axios from "utils/axiosInstance";

import { productReviews as demoProductReviews } from "__server__/__db__/vendor/data";
import connectDB from "lib/mongodb";
import { toRefundRequestDTO } from "lib/refunds";
import { toVendorReviewDTO } from "lib/reviews";
import { getShopBySlug } from "lib/shops";
import ProductReview from "models/ProductReview.model";
import RefundRequest from "models/RefundRequest.model";

const REFUND_FIELDS = "orderNo shopName name image amount status";
// The review columns the vendor table renders; the product snapshot supplies
// the product name/image, so only those nested paths are projected.
const REVIEW_FIELDS =
  "rating comment product.title product.thumbnail customer.name";

// The shop-scoped product reviews used by the vendor dashboard: a vendor only
// sees reviews left on products belonging to the shop in the URL, matched by the
// product's shop-slug snapshot. Reviews are read from the database, but because
// the review collections are demo-only (excluded from seeding and cleared by the
// purge) no review is ever written yet, so an empty result falls back to the
// bundled demo list until a real write path exists.
const getShopProductReviews = cache(async (shopSlug) => {
  if (!shopSlug) return [];

  await connectDB();
  const docs = await ProductReview.find({ "product.shop.slug": shopSlug })
    .sort({ _id: -1 })
    .select(REVIEW_FIELDS)
    .lean();

  if (docs.length > 0) return docs.map(toVendorReviewDTO);

  return demoProductReviews.map((review, index) => ({
    id: `demo-${index}`,
    rating: review.rating ?? 0,
    comment: review.comment || "",
    name: review.name || "",
    image: review.image || "",
    customer: review.customer || "",
  }));
});
// All refund requests, read from the database only; the static demo list under
// src/__server__/__db__/vendor is no longer consulted.
const getAllRefundRequests = cache(async () => {
  await connectDB();
  const docs = await RefundRequest.find()
    .sort({ _id: -1 })
    .select(REFUND_FIELDS)
    .lean();
  return docs.map(toRefundRequestDTO);
});
// The shop-scoped variant used by the vendor dashboard: a vendor may only load
// refund requests belonging to the shop in the URL, matched by shop name.
const getShopRefundRequests = cache(async (shopSlug) => {
  await connectDB();
  const shop = await getShopBySlug(shopSlug);
  if (!shop) return [];

  const docs = await RefundRequest.find({ shopName: shop.name })
    .sort({ _id: -1 })
    .select(REFUND_FIELDS)
    .lean();
  return docs.map(toRefundRequestDTO);
});
const getAllPayoutRequests = cache(async () => {
  const response = await axios.get("/api/vendor/payout-requests");
  return response.data;
});
export default {
  getShopProductReviews,
  getAllRefundRequests,
  getShopRefundRequests,
  getAllPayoutRequests
};