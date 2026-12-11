import mongoose from "mongoose";

import { formatDate } from "lib/dates";
import connectDB from "lib/mongodb";
import { cleanString } from "lib/sanitize";
import Order from "models/Order.model";
import Product from "models/Product.model";
import ProductReview, {
  PRODUCT_REVIEW_STATUSES,
} from "models/ProductReview.model";

export const REVIEW_LIMITS = {
  title: 120,
  comment: 2000,
  reply: 1000,
  storefrontList: 100,
  vendorList: 200,
};

const RATING_KEYS = [1, 2, 3, 4, 5];

function displayName(value) {
  return cleanString(value, 120) || "Customer";
}

function emptyDistribution() {
  return RATING_KEYS.reduce((out, key) => {
    out[key] = 0;
    return out;
  }, {});
}

function emptySummary() {
  return {
    average: 0,
    count: 0,
    total: 0,
    pending: 0,
    published: 0,
    hidden: 0,
    distribution: emptyDistribution(),
  };
}

function summarize(docs, { includeModeration = false } = {}) {
  const summary = emptySummary();
  const published = docs.filter((doc) => doc.status === "published");

  summary.total = docs.length;
  summary.pending = docs.filter((doc) => doc.status === "pending").length;
  summary.published = published.length;
  summary.hidden = docs.filter((doc) => doc.status === "hidden").length;

  if (published.length > 0) {
    let total = 0;

    for (const doc of published) {
      const rating = Math.min(5, Math.max(1, Number(doc.rating) || 0));
      summary.distribution[rating] += 1;
      total += rating;
    }

    summary.average = Math.round((total / published.length) * 10) / 10;
    summary.count = published.length;
  }

  return includeModeration
    ? summary
    : {
        average: summary.average,
        count: summary.count,
        distribution: summary.distribution,
      };
}

function replyDTO(reply) {
  if (!reply?.text) return null;

  return {
    text: reply.text,
    byName: reply.byName || "",
    date: formatDate(reply.at),
    at: reply.at ? new Date(reply.at).toISOString() : null,
  };
}

export function toPublicReviewDTO(doc) {
  return {
    id: String(doc?._id || ""),
    rating: Number(doc?.rating) || 0,
    title: doc?.title || "",
    comment: doc?.comment || "",
    customerName: doc?.customerName || "Customer",
    customerAvatar: doc?.customerAvatar || "",
    verifiedPurchase: Boolean(doc?.verifiedPurchase),
    date: formatDate(doc?.createdAt),
    createdAt: doc?.createdAt ? new Date(doc.createdAt).toISOString() : null,
    vendorReply: replyDTO(doc?.vendorReply),
  };
}

export function toVendorReviewDTO(doc) {
  return {
    ...toPublicReviewDTO(doc),
    status: doc?.status || "pending",
    product: {
      id: String(doc?.productId || ""),
      slug: doc?.productSlug || "",
      title: doc?.productTitle || "",
      image: doc?.productImage || "",
    },
  };
}

export async function getProductReviewSummary(productId) {
  if (!productId) return emptySummary();

  await connectDB();

  const docs = await ProductReview.find({
    productId: String(productId),
    status: "published",
  })
    .select("rating status")
    .lean();

  return summarize(docs);
}

export async function listProductReviews(
  productId,
  limit = REVIEW_LIMITS.storefrontList,
) {
  if (!productId) return [];

  await connectDB();

  const docs = await ProductReview.find({
    productId: String(productId),
    status: "published",
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return docs.map(toPublicReviewDTO);
}

export async function hasVerifiedPurchase(customerSub, productId) {
  if (!customerSub || !productId) return false;

  await connectDB();

  return Boolean(
    await Order.exists({
      "customer.sub": customerSub,
      status: "paid",
      "items.productId": productId,
    }),
  );
}

// Everything the storefront needs to render the signed-in reviewer's state.
// The purchase check is a single indexed lookup, so a product page can afford
// to compute the verified badge on every request.
export async function getReviewViewerState({ productId, user }) {
  if (!user?.sub) {
    return {
      signedIn: false,
      name: "",
      avatar: "",
      hasReviewed: false,
      review: null,
      verifiedPurchase: false,
    };
  }

  await connectDB();

  const [existing, verifiedPurchase] = await Promise.all([
    ProductReview.findOne({ productId, customerSub: user.sub }).lean(),
    hasVerifiedPurchase(user.sub, productId),
  ]);

  return {
    signedIn: true,
    name: displayName(user.name),
    avatar: user.avatar || "",
    hasReviewed: Boolean(existing),
    review: existing
      ? { ...toPublicReviewDTO(existing), status: existing.status }
      : null,
    verifiedPurchase,
  };
}

// Creates or updates the caller's one review for a product. Verified purchases
// publish immediately; everyone else lands in the vendor moderation queue.
export async function submitProductReview({
  productId,
  rating,
  title,
  comment,
  user,
}) {
  if (!user?.sub) return { error: "unauthenticated", status: 401 };
  if (!mongoose.isValidObjectId(productId)) {
    return { error: "product_invalid", status: 400 };
  }

  const score = Number(rating);

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { error: "rating_invalid", status: 400 };
  }

  const text = cleanString(comment, REVIEW_LIMITS.comment);

  if (text.length < 3) return { error: "comment_required", status: 400 };

  const heading = cleanString(title, REVIEW_LIMITS.title);

  await connectDB();

  const product = await Product.findById(productId).lean();

  if (!product || product.published === false) {
    return { error: "product_not_found", status: 404 };
  }
  if (!product.shopSlug)
    return { error: "product_not_reviewable", status: 400 };

  const verifiedPurchase = await hasVerifiedPurchase(user.sub, productId);
  const existing = await ProductReview.findOne({
    productId,
    customerSub: user.sub,
  });

  let status = "pending";

  if (existing?.status === "hidden") {
    status = "hidden";
  } else if (verifiedPurchase || existing?.status === "published") {
    status = "published";
  }

  const snapshot = {
    productId: String(product._id),
    productSlug: product.slug || "",
    productTitle: product.name || product.title || "",
    productImage:
      (Array.isArray(product.images) && product.images[0]) ||
      product.thumbnail ||
      "",
    shopSlug: product.shopSlug,
    customerSub: user.sub,
    customerName: displayName(user.name),
    customerAvatar: user.avatar || "",
    rating: score,
    title: heading,
    comment: text,
    status,
    verifiedPurchase,
  };

  let doc;

  if (existing) {
    doc = await ProductReview.findOneAndUpdate(
      { _id: existing._id, customerSub: user.sub },
      { $set: snapshot },
      { new: true, runValidators: true },
    ).lean();
  } else {
    try {
      const created = await ProductReview.create(snapshot);
      doc = created.toObject();
    } catch (error) {
      if (error?.code === 11000) {
        return { error: "already_reviewed", status: 409 };
      }
      throw error;
    }
  }

  return {
    review: toVendorReviewDTO(doc),
    status: doc.status,
    message:
      doc.status === "published"
        ? "Thanks — your review is live."
        : doc.status === "hidden"
          ? "Thanks — your review is hidden by the shop."
          : "Thanks — your review is awaiting shop approval.",
  };
}

export async function listShopReviews(shopSlug) {
  if (!shopSlug) {
    return { reviews: [], summary: emptySummary() };
  }

  await connectDB();

  const docs = await ProductReview.find({ shopSlug })
    .sort({ createdAt: -1 })
    .limit(REVIEW_LIMITS.vendorList)
    .lean();

  return {
    reviews: docs.map(toVendorReviewDTO),
    summary: summarize(docs, { includeModeration: true }),
  };
}

export async function updateShopReview({
  id,
  shopSlug,
  status,
  reply,
  byName,
}) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) {
    return { error: "review_invalid", status: 400 };
  }

  const $set = {};

  if (status !== undefined) {
    if (!PRODUCT_REVIEW_STATUSES.includes(status)) {
      return { error: "status_invalid", status: 400 };
    }
    $set.status = status;
  }

  if (reply !== undefined) {
    const text = cleanString(reply, REVIEW_LIMITS.reply);

    $set.vendorReply = text
      ? { text, byName: displayName(byName), at: new Date() }
      : null;
  }

  if (Object.keys($set).length === 0) {
    return { error: "no_fields", status: 400 };
  }

  await connectDB();

  const doc = await ProductReview.findOneAndUpdate(
    { _id: id, shopSlug },
    { $set },
    { new: true, runValidators: true },
  ).lean();

  if (!doc) return { error: "not_found", status: 404 };

  return { review: toVendorReviewDTO(doc) };
}

// Platform-admin reader. Kept read-only here; moderation belongs to the shop
// that owns the product so the admin table cannot drift from the vendor view.
export async function listAllReviews(limit = REVIEW_LIMITS.vendorList) {
  await connectDB();

  const docs = await ProductReview.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return docs.map(toVendorReviewDTO);
}
