import { NextResponse } from "next/server";

import { authenticateShopApiKey } from "lib/api-keys";
import { totalStock } from "lib/products/availability";
import { toClientProduct } from "lib/products/fields";
import connectDB from "lib/mongodb";
import Product from "models/Product.model";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function encodeCursor(product) {
  const payload = {
    t: new Date(product.updatedAt || product.createdAt || 0).getTime(),
    i: String(product._id),
  };

  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeCursor(cursor) {
  try {
    const payload = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    );

    if (
      !payload ||
      typeof payload.t !== "number" ||
      typeof payload.i !== "string"
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function parseUpdatedSince(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toInventoryProduct(product) {
  const client = toClientProduct(product);

  return {
    id: client.id,
    name: client.name,
    slug: client.slug,
    sku: product?.sku || "",
    price: client.price,
    salePrice: client.salePrice,
    stock: totalStock(product),
    sizes: client.sizes,
    categories: client.categories,
    brand: client.brand,
    published: client.published,
    updatedAt: product?.updatedAt
      ? new Date(product.updatedAt).toISOString()
      : null,
  };
}

export async function GET(request) {
  const auth = await authenticateShopApiKey(request);

  if (auth.error) return json({ error: auth.error }, auth.status);

  const params = new URL(request.url).searchParams;
  const updatedSince = parseUpdatedSince(params.get("updatedSince"));

  if (updatedSince === undefined) {
    return json({ error: "invalid_updated_since" }, 400);
  }

  const cursorParam = params.get("cursor");
  let cursor = null;

  if (cursorParam) {
    cursor = decodeCursor(cursorParam);

    if (!cursor) return json({ error: "invalid_cursor" }, 400);
  }

  const limitParam = params.get("limit");
  let limit = DEFAULT_LIMIT;

  if (limitParam !== null && limitParam !== "") {
    const parsed = Number(limitParam);

    if (!Number.isInteger(parsed) || parsed < 1) {
      return json({ error: "invalid_limit" }, 400);
    }

    limit = Math.min(MAX_LIMIT, parsed);
  }

  await connectDB();

  // All products for the key's shop, including unpublished ones, so inventory
  // is complete for sync consumers.
  const products = await Product.find({ shopSlug: auth.shop.slug })
    .select("name slug sku price salePrice stock sizes categories brand published updatedAt createdAt")
    .lean();

  const sorted = products
    .map((product) => ({
      product,
      time: new Date(product.updatedAt || product.createdAt || 0).getTime(),
      id: String(product._id),
    }))
    .filter(({ time }) => {
      if (!updatedSince) return true;

      return time >= updatedSince.getTime();
    })
    .filter(({ time, id }) => {
      if (!cursor) return true;

      if (time !== cursor.t) return time > cursor.t;

      return id > cursor.i;
    })
    .sort((a, b) => a.time - b.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const page = sorted.slice(0, limit);
  const hasMore = sorted.length > limit;
  const last = page[page.length - 1];

  return json({
    products: page.map(({ product }) => toInventoryProduct(product)),
    nextCursor: hasMore && last ? encodeCursor(last.product) : null,
    hasMore,
  });
}
