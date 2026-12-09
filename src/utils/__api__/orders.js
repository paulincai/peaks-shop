import { cache } from "react";
import mongoose from "mongoose";

import { getSession } from "lib/auth/server";
import { minorToMajor, num } from "lib/numbers";
import connectDB from "lib/mongodb";
import Order from "models/Order.model";

const PAGE_SIZE = 5;

// Orders carry no product image snapshot, and next/image rejects an empty src,
// so a bundled placeholder is used for the ordered-products thumbnails.
const FALLBACK_PRODUCT_IMAGE = "/assets/images/logo.svg";

// Stored statuses (`pending|paid|failed|canceled`) mapped to the customer order
// UI vocabulary, which the status chip and progress stepper key on.
const ORDER_STATUS_LABELS = {
  pending: "Pending",
  paid: "Processing",
  failed: "Cancelled",
  canceled: "Cancelled",
};

// Order document -> the shape the customer order list/detail views render. Every
// read below is scoped to the signed-in shopper's `customer.sub`, so one account
// cannot list or open another shopper's orders. The template's demo order list
// under src/__server__/__db__/orders is no longer consulted.
function toCustomerOrder(order) {
  return {
    id: String(order._id),
    status: ORDER_STATUS_LABELS[order.status] || "Pending",
    totalPrice: minorToMajor(order.amount),
    discount: 0,
    createdAt: order.paidAt || order.createdAt,
    deliveredAt: null,
    isDelivered: false,
    shippingAddress: order.customer?.name || order.customer?.email || "",
    items: (order.items || []).map((item) => ({
      product_id: item.productId,
      product_name: item.title,
      product_price: num(item.price),
      product_quantity: num(item.qty),
      product_img: item.image || item.thumbnail || FALLBACK_PRODUCT_IMAGE,
    })),
  };
}

async function currentSub() {
  const session = await getSession();

  return session?.sub || null;
}

export const getOrders = cache(async (page = 1) => {
  const sub = await currentSub();

  if (!sub) return { orders: [], totalOrders: 0, totalPages: 0, page: 1 };

  await connectDB();

  const filter = { "customer.sub": sub };
  const totalOrders = await Order.countDocuments(filter);
  const totalPages = Math.ceil(totalOrders / PAGE_SIZE);

  // Clamp the requested page so a stale `?page=` renders the last available
  // page instead of an empty list.
  const currentPage = Math.min(
    Math.max(Math.trunc(Number(page)) || 1, 1),
    Math.max(totalPages, 1),
  );

  const docs = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .lean();

  return {
    orders: docs.map(toCustomerOrder),
    totalOrders,
    totalPages,
    page: currentPage,
  };
});

export const getOrder = cache(async (id) => {
  const sub = await currentSub();

  if (!sub || !id || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const order = await Order.findOne({ _id: id, "customer.sub": sub }).lean();

  return order ? toCustomerOrder(order) : null;
});

export const getIds = cache(async () => {
  const sub = await currentSub();

  if (!sub) return [];

  await connectDB();

  const docs = await Order.find({ "customer.sub": sub }, { _id: 1 })
    .sort({ createdAt: -1 })
    .lean();

  return docs.map((doc) => ({ params: { id: String(doc._id) } }));
});

export default {
  getOrders,
  getOrder,
  getIds
};
