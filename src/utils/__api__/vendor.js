import { cache } from "react";

import connectDB from "lib/mongodb";
import { formatDate } from "lib/dates";
import { num } from "lib/numbers";
import { REFUND_FIELDS, toRefundRequestDTO } from "lib/refunds";
import { toVendorReviewDTO } from "lib/reviews";
import { getShopBySlug } from "lib/shops";
import PayoutRequest from "models/PayoutRequest.model";
import ProductReview from "models/ProductReview.model";
import RefundRequest from "models/RefundRequest.model";

// The review columns the vendor table renders; the product snapshot supplies
// the product name/image, so only those nested paths are projected.
const REVIEW_FIELDS =
  "rating comment product.title product.thumbnail customer.name";

// The shop-scoped product reviews used by the vendor dashboard: a vendor only
// sees reviews left on products belonging to the shop in the URL, matched by the
// product's shop-slug snapshot. Reviews are read from the database only; a shop
// with no reviews yet sees an empty table.
const getShopProductReviews = cache(async (shopSlug) => {
  if (!shopSlug) return [];

  await connectDB();
  const docs = await ProductReview.find({ "product.shop.slug": shopSlug })
    .sort({ _id: -1 })
    .select(REVIEW_FIELDS)
    .lean();

  return docs.map(toVendorReviewDTO);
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
// The shop-scoped payout requests used by the vendor dashboard: a vendor only
// sees requests belonging to the shop in the URL, matched by the shop-name
// snapshot on the request. Reads the same PayoutRequest collection the platform
// dashboard uses (not the demo axios mock) so the admin and vendor views cannot
// disagree on status or amount.
const getShopPayoutRequests = cache(async (shopSlug) => {
  await connectDB();
  const shop = await getShopBySlug(shopSlug);
  if (!shop) return [];

  const docs = await PayoutRequest.find({ shopName: shop.name })
    .sort({ _id: -1 })
    .select("no shopName requestAmount date createdAt status message")
    .lean();

  return docs.map((request, index) => ({
    no: request.no ?? index + 1,
    date: formatDate(request.date || request.createdAt),
    status: request.status || "Processing",
    amount: num(request.requestAmount),
    message: request.message || "",
  }));
});
export default {
  getShopProductReviews,
  getAllRefundRequests,
  getShopRefundRequests,
  getShopPayoutRequests
};