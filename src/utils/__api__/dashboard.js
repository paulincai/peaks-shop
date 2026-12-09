import { cache } from "react";

import mongoose from "mongoose";

// The admin/platform dashboard is DB-backed: every list and metric below reads a
// real MongoDB collection through its model, so a brand-new marketplace renders
// empty (no orders, no customers, one seller) instead of the template's seeded
// demo data. The previous axios-mock endpoints under src/__server__ are no
// longer consulted here.
import connectDB from "lib/mongodb";
import { USER_TYPES } from "lib/auth/roles";
import { formatDate } from "lib/dates";
import { minorToMajor, num, round2 } from "lib/numbers";
import { totalStock } from "lib/products/availability";
import { REFUND_FIELDS, toRefundRequestDTO } from "lib/refunds";
import { getShopBySlug } from "lib/shops";
import Brand from "models/Brand.model";
import EarningHistory from "models/EarningHistory.model";
import Order from "models/Order.model";
import PackagePayment from "models/PackagePayment.model";
import Payout from "models/Payout.model";
import PayoutRequest from "models/PayoutRequest.model";
import Product from "models/Product.model";
import ProductReview from "models/ProductReview.model";
import RefundRequest from "models/RefundRequest.model";
import Shop from "models/Shop.model";
import User from "models/User.model";

// The list rows render an avatar/image with next/image, which rejects an empty
// `src`. Real shops, users and products may not have an uploaded picture, so
// fall back to bundled placeholders.
const FALLBACK_AVATAR = "/assets/images/avatars/001-man.svg";
const FALLBACK_PRODUCT_IMAGE = "/assets/images/logo.svg";

// Order statuses as stored (`pending|paid|failed|canceled`) mapped to the admin
// order UI's vocabulary, which StatusWrapper and the OrderActions select key on.
const ORDER_STATUS_LABELS = {
  pending: "Pending",
  paid: "Processing",
  failed: "Cancelled",
  canceled: "Cancelled",
};

// Order document -> admin order shape (list and detail tables share it).
function toAdminOrderDTO(order) {
  return {
    id: String(order._id),
    status: ORDER_STATUS_LABELS[order.status] || "Pending",
    totalPrice: minorToMajor(order.amount),
    discount: 0,
    createdAt: order.paidAt || order.createdAt,
    shippingAddress: order.customer?.name || order.customer?.email || "",
    items: (order.items || []).map((item) => ({
      product_id: item.productId,
      product_name: item.title,
      product_price: num(item.price),
      product_quantity: num(item.qty),
      // Order lines store no image snapshot, so fall back to a placeholder that
      // next/image accepts instead of an empty `src`.
      product_img: item.image || item.thumbnail || FALLBACK_PRODUCT_IMAGE,
    })),
  };
}

// A shop owner or member is a seller, not a platform shopper, even though their
// account role is `customer` (roles and shop membership are separate). Their
// `sub` is excluded from the customer list and count so the two dashboards do
// not double-count the same person.
const nonCustomerSubs = cache(async () => {
  await connectDB();

  const shops = await Shop.find({}).select("ownerSub members.sub").lean();

  const subs = new Set();

  for (const shop of shops) {
    if (shop.ownerSub) subs.add(shop.ownerSub);
    for (const member of shop.members || []) {
      if (member.sub) subs.add(member.sub);
    }
  }

  return [...subs];
});

// dashboard
// Real marketplace metrics: seller/customer/product counts, gross sales from
// paid orders, commission from the earning ledger, and pending payout requests.
// Every value is 0 (or the seller count) on an empty, freshly-started DB.
const getPlatformSummary = cache(async () => {
  await connectDB();

  const excludedSubs = await nonCustomerSubs();

  const [
    totalSellers,
    totalProducts,
    activeProducts,
    totalCustomers,
    pendingPayouts,
    sellerDocs,
    payoutDocs,
    orderTotals,
    commissionTotals,
  ] = await Promise.all([
    Shop.countDocuments({}),
    Product.countDocuments({}),
    Product.countDocuments({ published: { $ne: false } }),
    User.countDocuments({
      role: USER_TYPES.CUSTOMER,
      sub: { $nin: excludedSubs },
    }),
    PayoutRequest.countDocuments({ status: "Processing" }),
    Shop.find({}).sort({ createdAt: 1 }).limit(5).lean(),
    PayoutRequest.find({}).sort({ createdAt: -1 }).limit(5).lean(),
    Order.aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    EarningHistory.aggregate([
      { $group: { _id: null, total: { $sum: "$adminCommission" } } },
    ]),
  ]);

  const ownerSubs = sellerDocs.map((shop) => shop.ownerSub).filter(Boolean);
  const owners = ownerSubs.length
    ? await User.find({ sub: { $in: ownerSubs } })
        .select("sub name avatar")
        .lean()
    : [];
  const ownerBySub = new Map(owners.map((owner) => [owner.sub, owner]));

  const topSellers = sellerDocs.map((shop) => {
    const owner = ownerBySub.get(shop.ownerSub);
    return {
      name: owner?.name || shop.name,
      shopName: shop.name,
      plan: "",
      balance: 0,
      image: shop.profilePicture || owner?.avatar || "",
    };
  });

  const recentPayouts = payoutDocs.map((request) => ({
    seller: request.seller || "",
    shopName: request.shopName || "",
    amount: num(request.requestAmount),
    status: request.status || "Processing",
  }));

  return {
    totalSellers,
    totalCustomers,
    activeProducts,
    totalProducts,
    pendingPayouts,
    grossSales: minorToMajor(orderTotals[0]?.total),
    commissionEarned: round2(commissionTotals[0]?.total),
    topSellers,
    recentPayouts,
  };
});

// products
const products = cache(async () => {
  await connectDB();

  const docs = await Product.find({})
    .select("slug name title brand price thumbnail images published categories")
    .sort({ createdAt: -1 })
    .lean();

  return docs.map((product) => ({
    id: String(product._id),
    slug: product.slug || "",
    title: product.name || product.title || "",
    // Rendered as an image by ProductRow, so never hand next/image an empty src.
    brand:
      typeof product.brand === "string" && product.brand
        ? product.brand
        : FALLBACK_PRODUCT_IMAGE,
    price: num(product.price),
    thumbnail:
      product.thumbnail ||
      (Array.isArray(product.images) ? product.images[0] : "") ||
      FALLBACK_PRODUCT_IMAGE,
    published: product.published !== false,
    categories: Array.isArray(product.categories) ? product.categories : [],
  }));
});

// brands
const brands = cache(async () => {
  await connectDB();

  const docs = await Brand.find({})
    .select("slug name title image logo featured")
    .sort({ name: 1 })
    .lean();

  return docs.map((brand) => ({
    id: String(brand._id),
    slug: brand.slug || "",
    name: brand.name || brand.title || "",
    image: brand.image || brand.logo || FALLBACK_PRODUCT_IMAGE,
    featured: Boolean(brand.featured),
  }));
});

// product reviews
// Same denormalized review snapshot the vendor reader uses (lib/reviews.js
// reviewRowFields), so the admin and vendor tables report the same fields.
const reviews = cache(async () => {
  await connectDB();

  const docs = await ProductReview.find({})
    .select("rating comment product.id product.title product.thumbnail customer.name")
    .sort({ _id: -1 })
    .lean();

  return docs.map(({ _id, ...rest }) => ({ ...rest, id: String(_id) }));
});

// orders
const orders = cache(async () => {
  await connectDB();

  const docs = await Order.find({})
    .select("status amount paidAt createdAt customer items")
    .sort({ createdAt: -1 })
    .lean();

  return docs.map(toAdminOrderDTO);
});

const getOrder = cache(async (id) => {
  if (!id || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const order = await Order.findById(id).lean();

  return order ? toAdminOrderDTO(order) : null;
});

// customers
const customers = cache(async () => {
  await connectDB();

  const excludedSubs = await nonCustomerSubs();

  const [docs, orderCounts] = await Promise.all([
    User.find({ role: USER_TYPES.CUSTOMER, sub: { $nin: excludedSubs } })
      .sort({ createdAt: -1 })
      .lean(),
    Order.aggregate([
      { $match: { "customer.sub": { $ne: null } } },
      { $group: { _id: "$customer.sub", count: { $sum: 1 } } },
    ]),
  ]);

  const countBySub = new Map(
    orderCounts.map((entry) => [entry._id, entry.count]),
  );

  return docs.map((user) => ({
    id: String(user._id),
    email: user.email || "",
    name: user.name || "",
    phone: user.phone || "",
    avatar: user.avatar || FALLBACK_AVATAR,
    balance: 0,
    orders: countBySub.get(user.sub) || 0,
  }));
});

// sellers: one row per real shop, with the owner resolved from the users
// collection. A marketplace with one shop lists exactly that one seller.
const sellers = cache(async () => {
  await connectDB();

  const shops = await Shop.find({})
    .select("ownerSub name slug phone profilePicture status")
    .sort({ createdAt: 1 })
    .lean();

  const ownerSubs = shops.map((shop) => shop.ownerSub).filter(Boolean);
  const owners = ownerSubs.length
    ? await User.find({ sub: { $in: ownerSubs } })
        .select("sub name phone avatar")
        .lean()
    : [];
  const ownerBySub = new Map(owners.map((owner) => [owner.sub, owner]));

  return shops.map((shop) => {
    const owner = ownerBySub.get(shop.ownerSub);
    return {
      name: owner?.name || shop.name,
      phone: shop.phone || owner?.phone || "",
      image: shop.profilePicture || owner?.avatar || FALLBACK_AVATAR,
      balance: 0,
      published: shop.status === "active",
      shopName: shop.name,
      package: "",
    };
  });
});

// refund request
// Platform-wide list for the admin dashboard, read from the database only. Only
// the columns the table renders are projected, newest first.
const refundRequests = cache(async () => {
  await connectDB();

  const docs = await RefundRequest.find()
    .sort({ _id: -1 })
    .select(REFUND_FIELDS)
    .lean();

  return docs.map(toRefundRequestDTO);
});

// package payments
const packagePayments = cache(async () => {
  await connectDB();

  const docs = await PackagePayment.find({})
    .select("no seller package amount payment date createdAt")
    .sort({ _id: -1 })
    .lean();

  return docs.map((payment, index) => ({
    no: payment.no ?? index + 1,
    seller: payment.seller || "",
    package: payment.package || "",
    amount: num(payment.amount),
    payment: payment.payment || "",
    date: formatDate(payment.date || payment.createdAt),
  }));
});

// earning history
// The commission ledger, newest first. `shopSlug` scopes the read to one shop so
// the vendor dashboard only sees its own earnings; the platform dashboard omits
// it and sees the whole marketplace. Empty until the first order settles, so the
// platform commission is 0 on a new marketplace.
const earningHistory = cache(async (shopSlug) => {
  await connectDB();

  const filter = {};

  if (shopSlug) {
    const shop = await getShopBySlug(shopSlug);
    if (!shop) return [];
    filter.shopSlug = shop.slug;
  }

  const docs = await EarningHistory.find(filter)
    .select("no orderNo shopName shopSlug adminCommission sellerEarning date")
    .sort({ _id: -1 })
    .lean();

  return docs.map((entry, index) => ({
    no: entry.no ?? index + 1,
    orderNo: entry.orderNo || "",
    shopName: entry.shopName || "",
    adminCommission: num(entry.adminCommission),
    sellerEarning: num(entry.sellerEarning),
    date: formatDate(entry.date),
  }));
});

// payouts
// `shopSlug` scopes the read to one shop for the vendor page; the platform
// dashboard omits it and sees every payout.
const payouts = cache(async (shopSlug) => {
  await connectDB();

  const filter = {};

  if (shopSlug) {
    const shop = await getShopBySlug(shopSlug);
    if (!shop) return [];
    filter.shopSlug = shop.slug;
  }

  const docs = await Payout.find(filter)
    .select("no sellerInfo amount date createdAt payment shopSlug")
    .sort({ _id: -1 })
    .lean();

  return docs.map((payout, index) => ({
    no: payout.no ?? index + 1,
    sellerInfo: payout.sellerInfo || "",
    amount: num(payout.amount),
    date: formatDate(payout.date || payout.createdAt),
    payment: payout.payment || "",
  }));
});

// payout requests
const payoutRequests = cache(async () => {
  await connectDB();

  const docs = await PayoutRequest.find({})
    .select("no seller shopName totalAmount requestAmount date createdAt status")
    .sort({ _id: -1 })
    .lean();

  return docs.map((request, index) => ({
    no: request.no ?? index + 1,
    seller: request.seller || "",
    shopName: request.shopName || "",
    totalAmount: num(request.totalAmount),
    requestAmount: num(request.requestAmount),
    date: formatDate(request.date || request.createdAt),
    status: request.status || "Processing",
  }));
});

// recent purchase
const recentPurchase = cache(async () => {
  await connectDB();

  const docs = await Order.find({ status: "paid" })
    .sort({ paidAt: -1, createdAt: -1 })
    .limit(6)
    .lean();

  return docs.map((order) => {
    const items = order.items || [];
    const [first] = items;

    return {
      id: `#${String(order._id).slice(-8).toUpperCase()}`,
      product: first
        ? items.length > 1
          ? `${first.title} +${items.length - 1}`
          : first.title
        : "Online order",
      payment: "Paid",
      amount: minorToMajor(order.amount),
    };
  });
});

// stock out products
const stockOutProducts = cache(async () => {
  await connectDB();

  const docs = await Product.find({})
    .select("name title price stock sizes")
    .lean();

  return docs
    .map((product) => ({
      product: product.name || product.title || "Untitled product",
      available: totalStock(product),
      amount: round2(product.price),
    }))
    .filter((product) => product.available <= 0)
    .slice(0, 6)
    .map((product) => ({
      product: product.product,
      stock: "00",
      amount: product.amount,
    }));
});

export default {
  brands,
  orders,
  reviews,
  sellers,
  payouts,
  products,
  getOrder,
  customers,
  getPlatformSummary,
  payoutRequests,
  recentPurchase,
  refundRequests,
  earningHistory,
  packagePayments,
  stockOutProducts,
};
