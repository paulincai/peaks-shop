import mongoose from "mongoose";
import { unstable_cache } from "next/cache";
import { cache } from "react";

import connectDB from "lib/mongodb";
import { getShopBySlug } from "lib/shops";
import { generateUniqueSlug, slugify } from "lib/slugs";
import Category from "models/Category.model";
import Product from "models/Product.model";

import { toStorefrontProduct } from "./fields";

const MAX_SLUG_ATTEMPTS = 20;

// The public storefront is the single Peaks Sports shop. Its catalogue and
// product pages resolve products from this shop rather than the template's
// seeded demo data.
export const STOREFRONT_SHOP_SLUG = "peaks-sports";

// Only the columns `toClientProduct` reads; keeps the per-shop list from loading
// full documents (descriptions, images, tags) it never renders.
const PRODUCT_LIST_FIELDS =
  "name slug price salePrice stock color sizes tags categories description images published";

// Storefront cards never render a description, so the public listing projection
// omits it to keep the landing-page payload small.
const STOREFRONT_LIST_FIELDS =
  "name slug price salePrice stock color sizes tags categories images published";

// Product slugs only need to be unique within one shop, matching how the
// storefront resolves `/shops/<slug>` products. Two shops may share a product
// name without colliding.

export async function listShopProducts(shopSlug) {
  if (!shopSlug) return [];

  await connectDB();

  return Product.find({ shopSlug })
    .sort({ createdAt: -1 })
    .select(PRODUCT_LIST_FIELDS)
    .lean();
}

// Resolves one published product for the public storefront. Unpublished
// products are treated as missing so a draft cannot be reached by guessing its
// URL. Request-cached so `generateMetadata` and the page share one query.
export const getStorefrontProduct = cache(async (slug) => {
  if (!slug) return null;

  await connectDB();

  return Product.findOne({
    shopSlug: STOREFRONT_SHOP_SLUG,
    slug,
    published: { $ne: false },
  }).lean();
});

// Published catalogue for the public storefront, newest first. Filtering and
// limiting happen in the query (not in the page after loading every product) so
// the landing page never materializes drafts or an unbounded list. Request-cached
// so the home page JSON-LD and the product grid share one read.
export const listStorefrontProducts = cache(async (shopSlug, limit = 60) => {
  if (!shopSlug) return [];

  await connectDB();

  return Product.find({ shopSlug, published: { $ne: false } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select(STOREFRONT_LIST_FIELDS)
    .lean();
});

// Catalogue count for lightweight surfaces such as the home OG card. Avoids
// materializing documents just to render a number.
export async function countStorefrontProducts(shopSlug = STOREFRONT_SHOP_SLUG) {
  if (!shopSlug) return 0;

  await connectDB();

  return Product.countDocuments({ shopSlug, published: { $ne: false } });
}

// Full published catalogue for machine-readable feeds (Google Merchant Center).
// The storefront list projection omits descriptions, so feeds read their own
// projection rather than re-fetching each product by slug.
export async function listStorefrontFeedProducts(limit = 1000) {
  await connectDB();

  return Product.find({
    shopSlug: STOREFRONT_SHOP_SLUG,
    published: { $ne: false },
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select(PRODUCT_LIST_FIELDS)
    .lean();
}

// Sitemap-only projection, cached across requests. The sitemap is dynamic so
// builds never require the database, but crawler hits should not re-read the
// whole catalogue or its heavy arrays.
export const listStorefrontSitemapProducts = unstable_cache(
  async () => {
    await connectDB();

    return Product.find({
      shopSlug: STOREFRONT_SHOP_SLUG,
      published: { $ne: false },
    })
      .sort({ createdAt: -1 })
      .select("slug updatedAt images")
      .lean();
  },
  ["storefront-sitemap-products"],
  { revalidate: 3600, tags: ["storefront-products"] },
);

// Other published products from the same shop, newest first, used for the
// "Related Products" rail on the product page.
export async function listRelatedStorefrontProducts(slug, limit = 4) {
  await connectDB();

  return Product.find({
    shopSlug: STOREFRONT_SHOP_SLUG,
    published: { $ne: false },
    slug: { $ne: slug },
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select(PRODUCT_LIST_FIELDS)
    .lean();
}

// The product-details page data: the product mapped to the storefront view shape
// plus its related products and owning shop. Returns null when the product does
// not exist (or is unpublished) so the route can render notFound(). Request-cached
// so generateMetadata and the page share one full read.
export const getStorefrontProductPage = cache(async (slug) => {
  const [product, shop] = await Promise.all([
    getStorefrontProduct(slug),
    getShopBySlug(STOREFRONT_SHOP_SLUG),
  ]);

  if (!product) return null;

  const related = await listRelatedStorefrontProducts(slug);

  return {
    product: toStorefrontProduct(product, shop),
    relatedProducts: related.map((item) => toStorefrontProduct(item, shop)),
  };
});

// Product categories are drawn from the shared category catalog: the shop's own
// categories plus the inherited global ones, so a vendor can assign either. Only
// the fields the form needs are projected, and duplicate names (the seeds repeat
// categories across demos) are collapsed into one option. The read is
// request-cached per shop rather than re-run for every create/edit form render.
const listCategoryOptions = cache(async (shopSlug) => {
  await connectDB();

  // `{ shopSlug: null }` matches both missing and null, which keeps the predicate
  // index-bound (unlike `$exists: false`), so the { shopSlug, name } index is used.
  const filter = shopSlug ? { shopSlug: { $in: [shopSlug, null] } } : {};

  const categories = await Category.find(filter, {
    name: 1,
    title: 1,
    slug: 1,
  }).lean();

  const options = [];
  const seen = new Set();

  for (const category of categories) {
    const label = String(category?.name || category?.title || "").trim();
    if (!label) continue;

    const value = String(category?.slug || label).trim();
    if (seen.has(value)) continue;

    seen.add(value);
    options.push({ value, label });
  }

  return options.sort((a, b) => a.label.localeCompare(b.label));
});

export { listCategoryOptions };

export async function createShopProduct({ shopSlug, ownerSub, fields }) {
  await connectDB();

  // generateUniqueSlug is a check-then-insert, so two concurrent creates
  // of the same name can both pass the check. The unique index on
  // { shopSlug, slug } rejects the loser; retry with the next suffix instead of
  // failing the request.
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = await generateUniqueSlug(slugify(fields.name), (candidate) =>
      Product.exists({ shopSlug, slug: candidate }),
    );
    const now = new Date();

    try {
      return await Product.create({
        shopSlug,
        ownerSub: ownerSub || null,
        slug,
        ...fields,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }

  const conflict = new Error("Could not allocate a unique product slug");
  conflict.code = 11000;
  throw conflict;
}

// Used by the API to resolve a product's owning shop before authorizing the
// caller, so membership is always checked against the product's real shop.
export async function findProductById(id) {
  if (!mongoose.isValidObjectId(id)) return null;

  await connectDB();

  return Product.findById(id).lean();
}

export async function getShopProduct(shopSlug, id) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  return Product.findOne({ _id: id, shopSlug }).lean();
}

export async function updateShopProduct(shopSlug, id, fields) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  return Product.findOneAndUpdate(
    { _id: id, shopSlug },
    { $set: { ...fields, updatedAt: new Date() } },
    { new: true },
  ).lean();
}

export async function deleteShopProduct(shopSlug, id) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  return Product.findOneAndDelete({ _id: id, shopSlug }).lean();
}
