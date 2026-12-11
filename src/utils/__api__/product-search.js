import mongoose from "mongoose";
import { cache } from "react";

import connectDB from "lib/mongodb";
import { STOREFRONT_SHOP_SLUG } from "lib/products";
import { toStorefrontProduct } from "lib/products/fields";
import { getShopBySlug } from "lib/shops";
import Category from "models/Category.model";
import Product from "models/Product.model";
import ProductReview from "models/ProductReview.model";

const PAGE_SIZE = 9;
const MAX_FILTER_VALUES = 30;
const SORT_VALUES = new Set(["relevance", "date", "asc", "desc"]);

const COLOR_SWATCHES = {
  black: "#1C1C1C",
  blackbold: "#000000",
  "dusty berry": "#A35D6A",
  "slate blue": "#64748B",
  white: "#FFFFFF",
};

const SORT_SPECS = {
  relevance: { createdAt: -1, name: 1 },
  date: { createdAt: -1, name: 1 },
  asc: { effectivePrice: 1, createdAt: -1 },
  desc: { effectivePrice: -1, createdAt: -1 },
};

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function parseArray(value) {
  const raw = firstValue(value);

  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(raw)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

function parsePrices(value) {
  const raw = parseArray(value);

  if (raw.length !== 2) return null;

  const min = Number(raw[0]);
  const max = Number(raw[1]);

  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;

  return [Math.max(0, Math.min(min, max)), Math.max(0, Math.max(min, max))];
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function humanizeCategory(value) {
  const text = String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "";

  return text.replace(/\b[a-z]/g, (character) => character.toUpperCase());
}

function colorHex(value) {
  return COLOR_SWATCHES[String(value || "").toLowerCase()] || "#BDBDBD";
}

function colorLabel(value) {
  return String(value || "").replace(/([a-z])([A-Z])/g, "$1 $2");
}

function effectivePriceExpression() {
  return {
    $cond: [
      {
        $and: [
          { $ne: ["$salePrice", null] },
          { $lt: ["$salePrice", "$price"] },
        ],
      },
      "$salePrice",
      "$price",
    ],
  };
}

const loadShop = cache(() => getShopBySlug(STOREFRONT_SHOP_SLUG));

// Builds the sidebar options from what the live catalogue actually contains:
// category slugs, product colours, and the effective price ceiling. Empty
// dimensions (for example brands on this single-brand store) are omitted so the
// filter panel never shows controls that cannot match anything.
export const getFilters = cache(async () => {
  await connectDB();

  const base = { shopSlug: STOREFRONT_SHOP_SLUG, published: { $ne: false } };

  const [categorySlugs, colors, priceBounds] = await Promise.all([
    Product.distinct("categories", base),
    Product.distinct("color", base),
    Product.aggregate([
      { $match: base },
      { $addFields: { effectivePrice: effectivePriceExpression() } },
      { $group: { _id: null, max: { $max: "$effectivePrice" } } },
    ]),
  ]);

  const normalizedCategorySlugs = [...new Set(categorySlugs.filter(Boolean))];
  const categoryDocs =
    normalizedCategorySlugs.length > 0
      ? await Category.find({ slug: { $in: normalizedCategorySlugs } })
          .select("slug name")
          .lean()
      : [];

  const categoryNames = new Map(
    categoryDocs.map((category) => [category.slug, category.name]),
  );

  const categories = normalizedCategorySlugs
    .map((slug) => ({
      label: categoryNames.get(slug) || humanizeCategory(slug),
      value: slug,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const colorOptions = [...new Set(colors.filter(Boolean))]
    .map((color) => ({
      label: colorLabel(color),
      value: color,
      hex: colorHex(color),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const maxPrice = Math.ceil(Number(priceBounds[0]?.max) || 0) || 300;

  return {
    brands: [],
    categories,
    colors: colorOptions,
    others: [
      { label: "On Sale", value: "sale" },
      { label: "In Stock", value: "stock" },
    ],
    priceRange: { min: 0, max: maxPrice },
  };
});

// Real catalogue search. Filters are resolved server-side so the client cannot
// widen a query or sort by an unbounded field, and the price comparison uses
// the same sale-price rule as the storefront cards and checkout.
export const getProducts = cache(
  async ({ q, page, sort, prices, colors, sales, rating, category }) => {
    await connectDB();

    const shop = await loadShop();
    const search = String(firstValue(q) || "")
      .trim()
      .slice(0, 120);
    const categoryFilter = String(firstValue(category) || "").trim();
    const sortValue = String(firstValue(sort) || "relevance");
    const sortKey = SORT_VALUES.has(sortValue) ? sortValue : "relevance";
    const pageNumber = Math.min(
      10_000,
      Math.max(1, Math.trunc(Number(firstValue(page)) || 1)),
    );
    const priceFilter = parsePrices(prices);
    const colorFilter = [
      ...new Set(parseArray(colors).map(String).filter(Boolean)),
    ].slice(0, MAX_FILTER_VALUES);
    const salesFilter = new Set(
      parseArray(sales)
        .map(String)
        .filter((value) => value === "sale" || value === "stock"),
    );
    const ratingFilter = Math.min(
      5,
      Math.max(0, Math.trunc(Number(firstValue(rating)) || 0)),
    );

    const match = {
      shopSlug: STOREFRONT_SHOP_SLUG,
      published: { $ne: false },
    };

    if (categoryFilter) match.categories = categoryFilter;
    if (colorFilter.length > 0) match.color = { $in: colorFilter };

    if (salesFilter.has("sale")) {
      match.$expr = {
        $and: [
          { $ne: ["$salePrice", null] },
          { $lt: ["$salePrice", "$price"] },
        ],
      };
    }

    if (salesFilter.has("stock")) {
      match.$or = [{ stock: { $gt: 0 } }, { "sizes.stock": { $gt: 0 } }];
    }

    if (search) {
      const terms = search
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6)
        .map(escapeRegex);

      match.$and = terms.map((term) => {
        const expression = { $regex: term, $options: "i" };

        return {
          $or: [
            { name: expression },
            { description: expression },
            { tags: expression },
            { categories: expression },
            { color: expression },
          ],
        };
      });
    }

    if (ratingFilter > 0) {
      const ratedProducts = await ProductReview.aggregate([
        { $match: { shopSlug: STOREFRONT_SHOP_SLUG, status: "published" } },
        { $group: { _id: "$productId", average: { $avg: "$rating" } } },
        { $match: { average: { $gte: ratingFilter } } },
      ]);

      const ids = ratedProducts
        .map((item) => item._id)
        .filter((id) => mongoose.isValidObjectId(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      if (ids.length === 0) {
        return {
          products: [],
          pageCount: 1,
          totalProducts: 0,
          firstIndex: 0,
          lastIndex: 0,
        };
      }

      match._id = { $in: ids };
    }

    const pipeline = [
      { $match: match },
      { $addFields: { effectivePrice: effectivePriceExpression() } },
    ];

    if (priceFilter) {
      pipeline.push({
        $match: {
          effectivePrice: { $gte: priceFilter[0], $lte: priceFilter[1] },
        },
      });
    }

    const countRows = await Product.aggregate([
      ...pipeline,
      { $count: "total" },
    ]);
    const totalProducts = Number(countRows[0]?.total) || 0;
    const pageCount = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
    const effectivePage = Math.min(pageNumber, pageCount);

    const docs = await Product.aggregate([
      ...pipeline,
      { $sort: SORT_SPECS[sortKey] || SORT_SPECS.relevance },
      { $skip: (effectivePage - 1) * PAGE_SIZE },
      { $limit: PAGE_SIZE },
    ]);

    const products = docs.map((product) => toStorefrontProduct(product, shop));
    const firstIndex =
      totalProducts > 0 ? (effectivePage - 1) * PAGE_SIZE + 1 : 0;
    const lastIndex =
      totalProducts > 0
        ? Math.min(
            totalProducts,
            (effectivePage - 1) * PAGE_SIZE + products.length,
          )
        : 0;

    return {
      products,
      pageCount,
      totalProducts,
      firstIndex,
      lastIndex,
    };
  },
);
