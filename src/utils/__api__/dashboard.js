import { cache } from "react";
import axios from "utils/axiosInstance";

import connectDB from "lib/mongodb";
import { toRefundRequestDTO } from "lib/refunds";
import RefundRequest from "models/RefundRequest.model";

// dashboard
const getPlatformSummary = cache(async () => {
  const response = await axios.get("/api/admin/platform-summary");
  return response.data;
});
const getAllCard = cache(async () => {
  const response = await axios.get("/api/admin/dashboard-cards");
  return response.data;
});
const recentPurchase = cache(async () => {
  const response = await axios.get("/api/admin/recent-purchase");
  return response.data;
});
const stockOutProducts = cache(async () => {
  const response = await axios.get("/api/admin/stock-out-products");
  return response.data;
});

// products
const products = cache(async () => {
  const response = await axios.get("/api/admin/products");
  return response.data;
});
const category = cache(async () => {
  const response = await axios.get("/api/admin/category");
  return response.data;
});
const brands = cache(async () => {
  const response = await axios.get("/api/admin/brands");
  return response.data;
});
const reviews = cache(async () => {
  const response = await axios.get("/api/admin/reviews");
  return response.data;
});

// orders
const orders = cache(async () => {
  const response = await axios.get("/api/admin/orders");
  return response.data;
});
const getOrder = cache(async (id) => {
  const response = await axios.get("/api/admin/orders/1", {
    params: {
      id,
    },
  });
  return response.data;
});

// customers
const customers = cache(async () => {
  const response = await axios.get("/api/admin/customers");
  return response.data;
});

// refund request
// Platform-wide list for the admin dashboard, read from the database only; the
// static demo list under src/__server__/__db__/dashboard is no longer consulted.
// Only the columns the table renders are projected, newest first.
const refundRequests = cache(async () => {
  await connectDB();
  const docs = await RefundRequest.find()
    .sort({ _id: -1 })
    .select("orderNo shopName name image amount status")
    .lean();
  return docs.map(toRefundRequestDTO);
});

// sellers
const sellers = cache(async () => {
  const response = await axios.get("/api/admin/sellers");
  return response.data;
});
const packagePayments = cache(async () => {
  const response = await axios.get("/api/admin/package-payments");
  return response.data;
});
const earningHistory = cache(async () => {
  const response = await axios.get("/api/admin/earning-history");
  return response.data;
});
const payouts = cache(async () => {
  const response = await axios.get("/api/admin/payouts");
  return response.data;
});
const payoutRequests = cache(async () => {
  const response = await axios.get("/api/admin/payout-requests");
  return response.data;
});
export default {
  brands,
  orders,
  reviews,
  sellers,
  payouts,
  products,
  category,
  getOrder,
  customers,
  getAllCard,
  getPlatformSummary,
  payoutRequests,
  recentPurchase,
  refundRequests,
  earningHistory,
  packagePayments,
  stockOutProducts,
};
