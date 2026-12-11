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
  // A product has one color and a small, bounded set of sizes. These caps keep
  // a single malformed request from writing an unbounded nested array.
  color: 40,
  sizes: 20,
  sizeLength: 16,
};

function cleanNumber(value) {
  if (value === null || value === undefined || value === "") return null;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0 ? number : null;
}

// Reads a persisted `sizes` value into the canonical `{ size, stock }` shape.
// Older documents store a bare string array (`["S","M",...]`), so those entries
// normalize to zero stock rather than crashing the storefront: a legacy product
// reads as "Not available" until a vendor sets real quantities.
export function readProductSizes(value) {
  if (!Array.isArray(value)) return [];

  const sizes = [];
  const seen = new Set();

  for (const entry of value) {
    const label = cleanString(
      typeof entry === "string" ? entry : entry?.size,
      PRODUCT_FIELD_LIMITS.sizeLength,
    );

    if (!label || seen.has(label)) continue;

    const rawStock = typeof entry === "string" ? 0 : Number(entry?.stock);
    const stock =
      Number.isFinite(rawStock) && rawStock > 0 ? Math.trunc(rawStock) : 0;

    seen.add(label);
    sizes.push({ size: label, stock });

    if (sizes.length >= PRODUCT_FIELD_LIMITS.sizes) break;
  }

  return sizes;
}

// Validates a write payload's `sizes` value. Returns `{ sizes }` or
// `{ error: "sizes_invalid" }`. Strings are accepted for backwards
// compatibility and coerced to zero stock, matching readProductSizes.
export function normalizeSizes(value) {
  if (!Array.isArray(value)) return { error: "sizes_invalid" };

  const sizes = [];
  const seen = new Set();

  for (const entry of value) {
    const label = cleanString(
      typeof entry === "string" ? entry : entry?.size,
      PRODUCT_FIELD_LIMITS.sizeLength,
    );

    if (!label || seen.has(label)) continue;

    const rawStock = typeof entry === "string" ? 0 : entry?.stock;
    const stock =
      rawStock === undefined || rawStock === null || rawStock === ""
        ? 0
        : Number(rawStock);

    if (
      !Number.isFinite(stock) ||
      stock < 0 ||
      stock > PRODUCT_FIELD_LIMITS.stock
    ) {
      return { error: "sizes_invalid" };
    }

    seen.add(label);
    sizes.push({ size: label, stock: Math.trunc(stock) });

    if (sizes.length >= PRODUCT_FIELD_LIMITS.sizes) break;
  }

  return { sizes };
}

// Required fields and the error code returned when a create request omits one.
// `stock` is required only when `sizes` is absent (see normalizeProductInput):
// when sizes are supplied, the scalar total is derived from them instead.
const REQUIRED_CREATE_ERRORS = {
  name: "name_required",
  description: "description_required",
  price: "price_invalid",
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

  if (body.stock !== undefined && body.sizes === undefined) {
    const stock = cleanNumber(body.stock);

    if (stock === null || stock > PRODUCT_FIELD_LIMITS.stock) {
      return { error: "stock_invalid" };
    }

    fields.stock = Math.trunc(stock);
  }

  // When sizes are present they are the source of truth for inventory: the
  // scalar `stock` is recomputed as the sum so legacy list/read paths that use
  // `stock` cannot diverge from the per-size array. Any client-supplied `stock`
  // is deliberately ignored here.
  if (body.sizes !== undefined) {
    const result = normalizeSizes(body.sizes);

    if (result.error) return result;

    fields.sizes = result.sizes;
    fields.stock = result.sizes.reduce(
      (total, entry) => total + entry.stock,
      0,
    );
  }

  if (body.color !== undefined) {
    fields.color = cleanString(body.color, PRODUCT_FIELD_LIMITS.color);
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

  // Inventory can be expressed either as per-size rows or, for products without
  // sizes, as a single scalar. Requiring one of them keeps a create from
  // silently producing an unstocked product with neither.
  if (body.stock === undefined && body.sizes === undefined) {
    return { error: "stock_invalid" };
  }

  const result = normalizeProductPatchInput(body);

  if (result.error) return result;

  return {
    fields: {
      salePrice: null,
      tags: [],
      images: [],
      published: true,
      sizes: [],
      color: "",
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
    color: String(product?.color || "").trim(),
    brand: String(product?.brand || "").trim(),
    sizes: readProductSizes(product?.sizes),
    tags: Array.isArray(product?.tags) ? product.tags : [],
    categories: Array.isArray(product?.categories) ? product.categories : [],
    description: product?.description || "",
    images: Array.isArray(product?.images) ? product.images : [],
    published: Boolean(product?.published),
  };
}

// Maps a persisted product (and its shop, when known) onto the shape the
// storefront cards and the product-details page render: the card fields
// (title/thumbnail/price) plus the sale price, discount, rating, and shop link
// the details view shows. Keeping this next to toClientProduct means the
// storefront and vendor API read the same normalized record.
export function toStorefrontProduct(product, shop) {
  const client = toClientProduct(product);
  const hasSale = client.salePrice !== null && client.salePrice < client.price;
  const price = hasSale ? client.salePrice : client.price;
  const discount =
    hasSale && client.price > 0
      ? Math.round(((client.price - client.salePrice) / client.price) * 100)
      : 0;

  return {
    ...client,
    title: client.name,
    thumbnail: client.images[0] || "",
    price,
    originalPrice: hasSale ? client.price : null,
    discount,
    rating: Number(product?.rating) || 0,
    updatedAt: product?.updatedAt
      ? new Date(product.updatedAt).toISOString()
      : null,
    shop: shop
      ? {
          id: String(shop._id || shop.id || ""),
          slug: shop.slug || "",
          name: shop.name || "",
        }
      : null,
  };
}
