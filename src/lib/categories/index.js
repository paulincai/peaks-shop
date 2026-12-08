import mongoose from "mongoose";

import connectDB from "lib/mongodb";
import { cleanString, cleanStringArray } from "lib/sanitize";
import { generateUniqueSlug, slugify } from "lib/slugs";
import Category from "models/Category.model";

export const CATEGORY_FIELD_LIMITS = {
  name: 160,
  description: 4000,
  parent: 160,
  images: 10,
  imageLength: 2048,
};

const MAX_SLUG_ATTEMPTS = 20;

// The plain, serializable category handed to client components and API callers.
// The seeded fixtures store a single `image` and an array `parent`; both are
// normalized so the UI only ever deals with one shape.
export function toClientCategory(category) {
  const images = Array.isArray(category?.images)
    ? category.images.filter(Boolean)
    : [];

  if (images.length === 0 && category?.image) images.push(category.image);

  const rawParent = Array.isArray(category?.parent)
    ? category.parent[0]
    : category?.parent;

  return {
    id: String(category?._id || category?.id || ""),
    name: category?.name || category?.title || "",
    slug: category?.slug || "",
    description: category?.description || "",
    parent: typeof rawParent === "string" ? rawParent : "",
    featured: Boolean(category?.featured),
    image: images[0] || "",
    images,
    // Empty for the global (seeded / platform-admin) catalog; set for the
    // vendor-owned categories scoped to one shop.
    shopSlug: category?.shopSlug || "",
  };
}

// Validates and normalizes a category payload. `requireName` distinguishes a
// create (name mandatory) from a partial patch (only supplied keys validated),
// so the row's featured toggle can update one field without resending the rest.
export function normalizeCategoryInput(body, { requireName = false } = {}) {
  if (!body || typeof body !== "object") return { error: "invalid_request" };

  const fields = {};

  if (body.name !== undefined || requireName) {
    const name = cleanString(body.name, CATEGORY_FIELD_LIMITS.name);

    if (!name) return { error: "name_required" };

    fields.name = name;
  }

  if (body.description !== undefined) {
    fields.description = cleanString(
      body.description,
      CATEGORY_FIELD_LIMITS.description,
    );
  }

  if (body.parent !== undefined) {
    fields.parent = cleanString(body.parent, CATEGORY_FIELD_LIMITS.parent);
  }

  if (body.featured !== undefined) {
    fields.featured = body.featured !== false;
  }

  if (body.images !== undefined) {
    fields.images = cleanStringArray(body.images, {
      maxItems: CATEGORY_FIELD_LIMITS.images,
      maxLength: CATEGORY_FIELD_LIMITS.imageLength,
    });
  }

  if (Object.keys(fields).length === 0) return { error: "no_fields" };

  return { fields };
}

// Categories only need a unique slug within the catalog. It is generated once on
// create and then left stable, because products reference the slug and renaming a
// category must not silently orphan them.
export async function listCategories() {
  await connectDB();

  const categories = await Category.find().sort({ name: 1 }).lean();

  return categories.map(toClientCategory);
}

export async function getCategory(id) {
  if (!mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findById(id).lean();

  return category ? toClientCategory(category) : null;
}

export async function createCategory(fields) {
  await connectDB();

  const slug = await generateUniqueSlug(slugify(fields.name), (candidate) =>
    Category.exists({ slug: candidate }),
  );
  const now = new Date();

  const category = await Category.create({
    ...fields,
    slug,
    createdAt: now,
    updatedAt: now,
  });

  return toClientCategory(category);
}

export async function updateCategory(id, fields) {
  if (!mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findByIdAndUpdate(
    id,
    { $set: { ...fields, updatedAt: new Date() } },
    { new: true },
  ).lean();

  return category ? toClientCategory(category) : null;
}

export async function deleteCategory(id) {
  if (!mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findByIdAndDelete(id).lean();

  return category ? toClientCategory(category) : null;
}

// ---------------------------------------------------------------------------
// Vendor (shop-scoped) categories
//
// Vendors manage their own category list on top of the global catalog. Shop
// categories carry a `shopSlug`; the global (seeded / platform-admin) catalog
// does not. Because products reference categories by slug, shop slugs are
// allocated against the whole collection so a shop category never shadows a
// global one. Vendor edits only ever touch documents carrying their shopSlug.
// ---------------------------------------------------------------------------

export async function listShopCategories(shopSlug) {
  if (!shopSlug) return [];

  await connectDB();

  const categories = await Category.find({ shopSlug }).sort({ name: 1 }).lean();

  return categories.map(toClientCategory);
}

export async function getShopCategory(shopSlug, id) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findOne({ _id: id, shopSlug }).lean();

  return category ? toClientCategory(category) : null;
}

// Used by the vendor API to resolve a category's owning shop before authorizing
// the caller, so membership is always checked against the category's real shop.
export async function findCategoryById(id) {
  if (!mongoose.isValidObjectId(id)) return null;

  await connectDB();

  return Category.findById(id).lean();
}

export async function createShopCategory({ shopSlug, ownerSub, fields }) {
  await connectDB();

  // generateUniqueSlug is a check-then-insert, so two concurrent creates with the
  // same name can both pass the check. The unique { shopSlug, slug } index rejects
  // the loser; retry with the next suffix instead of failing the request, matching
  // createShopProduct.
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = await generateUniqueSlug(slugify(fields.name), (candidate) =>
      Category.exists({ slug: candidate }),
    );
    const now = new Date();

    try {
      const category = await Category.create({
        shopSlug,
        ownerSub: ownerSub || null,
        slug,
        ...fields,
        createdAt: now,
        updatedAt: now,
      });

      return toClientCategory(category);
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }

  const conflict = new Error("Could not allocate a unique category slug");
  conflict.code = 11000;
  throw conflict;
}

export async function updateShopCategory(shopSlug, id, fields) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findOneAndUpdate(
    { _id: id, shopSlug },
    { $set: { ...fields, updatedAt: new Date() } },
    { new: true },
  ).lean();

  return category ? toClientCategory(category) : null;
}

export async function deleteShopCategory(shopSlug, id) {
  if (!shopSlug || !mongoose.isValidObjectId(id)) return null;

  await connectDB();

  const category = await Category.findOneAndDelete({ _id: id, shopSlug }).lean();

  return category ? toClientCategory(category) : null;
}
