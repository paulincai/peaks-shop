import { cache } from "react";
import axios from "utils/axiosInstance";

import connectDB from "lib/mongodb";
import { toRefundRequestDTO } from "lib/refunds";
import { getShopBySlug } from "lib/shops";
import RefundRequest from "models/RefundRequest.model";

const REFUND_FIELDS = "orderNo shopName name image amount status";

const getAllProductReviews = cache(async () => {
  const response = await axios.get("/api/vendor/product-reviews");
  return response.data;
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
  getAllProductReviews,
  getAllRefundRequests,
  getShopRefundRequests,
  getAllPayoutRequests
};