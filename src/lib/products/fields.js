import { cleanString, cleanStringArray } from "lib/sanitize";

// Product field projection and validation shared by the vendor product form
// (client), the vendor pages that prefill it, and the product API routes that
// persist it, so the three cannot drift apart. This module must stay
// dependency-free so it can be imported from client components.

export const PRODUCT_FIELD_LIMITS = {
  name: 160,
  description: 4000,
  tags: 30,
  categories: 20,
  images: 10,
  tagLength: 40,
  categoryLength: 80,
  imageLength: 2048,
  price: 1_000_000_000,
  stock: 1_000_000,
};

function cleanNumber(value) {
  if (value === null || value === undefined || value === "") return null;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0 ? number : null;
}

// Required fields and the error code returned when a create request omits one.
const REQUIRED_CREATE_ERRORS = {
  name: "name_required",
  description: "description_required",
  price: "price_invalid",
  stock: "stock_invalid",
  categories: "category_required",
};

// Validates and normalizes a partial update payload. Only keys present in the
// body are validated and returned, so a caller can update one field (for
// example the published toggle) without supplying the whole product. Returns
// `{ fields }` or `{ error }` with a stable code the client maps to a message.
export function normalizeProductPatchInput(body) {
  if (!body || typeof body !== "object") return { error: "invalid_request" };

  const fields = {};

  if (body.name !== undefined) {
    const name = cleanString(body.name, PRODUCT_FIELD_LIMITS.name);

    if (!name) return { error: "name_required" };
    if (name.length < 2) return { error: "name_too_short" };

    fields.name = name;
  }

  if (body.description !== undefined) {
    const description = cleanString(
      body.description,
      PRODUCT_FIELD_LIMITS.description,
    );

    if (!description) return { error: "description_required" };

    fields.description = description;
  }

  if (body.price !== undefined) {
    const price = cleanNumber(body.price);

    if (price === null || price > PRODUCT_FIELD_LIMITS.price) {
      return { error: "price_invalid" };
    }

    fields.price = price;
  }

  if (body.stock !== undefined) {
    const stock = cleanNumber(body.stock);

    if (stock === null || stock > PRODUCT_FIELD_LIMITS.stock) {
      return { error: "stock_invalid" };
    }

    fields.stock = Math.trunc(stock);
  }

  if (body.salePrice !== undefined) {
    if (body.salePrice === null || body.salePrice === "") {
      fields.salePrice = null;
    } else {
      const salePrice = cleanNumber(body.salePrice);

      if (salePrice === null) return { error: "sale_price_invalid" };

      fields.salePrice = salePrice;
    }
  }

  if (body.categories !== undefined) {
    const categories = cleanStringArray(body.categories, {
      maxItems: PRODUCT_FIELD_LIMITS.categories,
      maxLength: PRODUCT_FIELD_LIMITS.categoryLength,
    });

    if (categories.length === 0) return { error: "category_required" };

    fields.categories = categories;
  }

  if (body.tags !== undefined) {
    fields.tags = cleanStringArray(body.tags, {
      maxItems: PRODUCT_FIELD_LIMITS.tags,
      maxLength: PRODUCT_FIELD_LIMITS.tagLength,
    });
  }

  if (body.images !== undefined) {
    fields.images = cleanStringArray(body.images, {
      maxItems: PRODUCT_FIELD_LIMITS.images,
      maxLength: PRODUCT_FIELD_LIMITS.imageLength,
    });
  }

  if (body.published !== undefined) {
    fields.published = body.published !== false;
  }

  if (Object.keys(fields).length === 0) return { error: "no_fields" };

  // The sale price can only be compared against a price supplied in the same
  // request; the form always sends both.
  if (
    fields.salePrice != null &&
    fields.price !== undefined &&
    fields.salePrice > fields.price
  ) {
    return { error: "sale_price_exceeds_price" };
  }

  return { fields };
}

// Validates a full create payload: the core fields must be present, then the
// same per-field rules apply. Optional fields default so new products always
// carry tags, images, a sale price, and a published flag.
export function normalizeProductInput(body) {
  if (!body || typeof body !== "object") return { error: "invalid_request" };

  for (const [key, error] of Object.entries(REQUIRED_CREATE_ERRORS)) {
    if (body[key] === undefined) return { error };
  }

  const result = normalizeProductPatchInput(body);

  if (result.error) return result;

  return {
    fields: {
      salePrice: null,
      tags: [],
      images: [],
      published: true,
      ...result.fields,
    },
  };
}

// The plain, serializable product handed to client components and API callers.
export function toClientProduct(product) {
  return {
    id: String(product?._id || product?.id || ""),
    name: product?.name || "",
    slug: product?.slug || "",
    price: Number(product?.price) || 0,
    salePrice:
      product?.salePrice === null || product?.salePrice === undefined
        ? null
        : Number(product.salePrice),
    stock: Number(product?.stock) || 0,
    tags: Array.isArray(product?.tags) ? product.tags : [],
    categories: Array.isArray(product?.categories) ? product.categories : [],
    description: product?.description || "",
    images: Array.isArray(product?.images) ? product.images : [],
    published: Boolean(product?.published),
  };
}
