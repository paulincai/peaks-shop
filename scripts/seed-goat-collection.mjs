// Seed the Peaks Sports "G.O.A.T. OFF-TRAIL" collection.
//
// This is a small, repeatable catalog job rather than a full template reseed:
//   * normalizes the source photography in ./merc to optimized WebP (the same
//     transform the product upload widget applies to future uploads),
//   * uploads the WebP objects to S3 under the `products` scope,
//   * upserts the collection category and the six products for peaks-sports.
//
// It is idempotent: re-running keeps each product's existing images unless
// --reupload is passed, and only ever writes the `goat-off-trail` category and
// the six products named below. Existing catalog data is not touched.
//
// Usage:
//   node --no-warnings scripts/seed-goat-collection.mjs
//   node --no-warnings scripts/seed-goat-collection.mjs --reupload
//   node --no-warnings scripts/seed-goat-collection.mjs --dry-run

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

const mongoose = (await import("mongoose")).default;
const { optimizeProductImage } = await import("../src/lib/storage/images.js");
const { uploadImage } = await import("../src/lib/storage/s3.js");

const MERC_DIR = path.join(process.cwd(), "merc");
const SHOP_SLUG = "peaks-sports";
const CATEGORY = {
  name: "G.O.A.T. OFF-TRAIL",
  title: "G.O.A.T. OFF-TRAIL",
  slug: "goat-off-trail",
  description: "The G.O.A.T. OFF-TRAIL collection.",
};

// imageFiles are ordered front first, back second; the first image becomes the
// storefront thumbnail.
const PRODUCTS = [
  {
    slug: "the-classic",
    name: "THE CLASSIC",
    color: "BlackBold",
    description: "Rugged and rooted in the mountains.",
    imageFiles: ["1.png", "2.png"],
  },
  {
    slug: "the-original",
    name: "THE ORIGINAL",
    color: "Black",
    description: "Timeless simplicity. Pure G.O.A.T. identity.",
    imageFiles: ["3.png", "4.png"],
  },
  {
    slug: "the-original-white",
    name: "THE ORIGINAL — WHITE",
    color: "White",
    description: "Timeless simplicity in pure white. Pure G.O.A.T. identity.",
    imageFiles: ["5.png", "6.png"],
  },
  {
    slug: "the-unbreakable",
    name: "THE UNBREAKABLE",
    color: "Black",
    description: "Built on resilience. Never give up.",
    imageFiles: ["7.png", "8.png"],
  },
  {
    slug: "the-free-spirit",
    name: "THE FREE SPIRIT",
    color: "Slate Blue",
    description: "Wild at heart. Made for adventure.",
    imageFiles: ["9.png"],
  },
  {
    slug: "the-baad-goat",
    name: "THE BAAD GOAT",
    color: "Dusty Berry",
    description: "Playfully rebellious. Unapologetically different.",
    imageFiles: ["10.png"],
  },
];

const PRICE = 200;
// This catalogue only carries sizes up to XL.
const SIZES = ["S", "M", "L", "XL"];
// A few units per size so the seeded storefront is buyable rather than reading
// "Not available" everywhere. The scalar `stock` is derived as their sum.
const DEMO_STOCK_PER_SIZE = 8;
const TAGS = ["goat", "off-trail", "t-shirt"];

const args = new Set(process.argv.slice(2));
const reupload = args.has("--reupload");
const dryRun = args.has("--dry-run");

function colorTag(color) {
  return String(color).toLowerCase().replace(/\s+/g, "-");
}

async function optimizeAndUpload(imageFiles) {
  const images = [];

  for (const file of imageFiles) {
    const source = path.join(MERC_DIR, file);

    if (!fs.existsSync(source)) {
      throw new Error(
        `Missing source image: ${path.relative(process.cwd(), source)}`,
      );
    }

    const original = fs.readFileSync(source);
    const buffer = await optimizeProductImage(original);
    const { key, url } = await uploadImage({
      buffer,
      contentType: "image/webp",
      scope: "products",
    });

    console.log(
      `  uploaded ${file} -> ${url} (${(buffer.length / 1024).toFixed(1)} KB)`,
    );
    images.push({ key, url });
  }

  return images;
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is required; configure it in secrets/secrets.json.",
    );
  }

  console.log(
    `[goat] ${dryRun ? "DRY RUN — no writes" : "Seeding"} ${PRODUCTS.length} products into ${SHOP_SLUG}`,
  );

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 12000,
  });
  const db = mongoose.connection.db;

  const shop = await db.collection("shops").findOne({ slug: SHOP_SLUG });

  if (!shop) {
    throw new Error(
      `Shop "${SHOP_SLUG}" was not found; nothing to attach products to.`,
    );
  }

  const now = new Date();
  const categoryDoc = {
    ...CATEGORY,
    shopSlug: SHOP_SLUG,
    source: SHOP_SLUG,
    updatedAt: now,
  };

  if (!dryRun) {
    await db
      .collection("categories")
      .updateOne(
        { shopSlug: SHOP_SLUG, slug: CATEGORY.slug },
        { $set: categoryDoc, $setOnInsert: { createdAt: now } },
        { upsert: true },
      );
    console.log(`[goat] category "${CATEGORY.name}" ready`);
  }

  for (const product of PRODUCTS) {
    const existing = await db.collection("products").findOne({
      shopSlug: SHOP_SLUG,
      slug: product.slug,
    });

    let images = existing?.images || [];

    if (dryRun) {
      console.log(`[goat] would upsert ${product.name} (${product.slug})`);
      continue;
    }

    if (reupload || images.length === 0) {
      console.log(`[goat] processing images for ${product.name}`);
      const uploaded = await optimizeAndUpload(product.imageFiles);
      images = uploaded.map((item) => item.url);
    } else {
      console.log(`[goat] keeping existing images for ${product.name}`);
    }

    const sizes = SIZES.map((size) => ({
      size,
      stock: DEMO_STOCK_PER_SIZE,
    }));

    const fields = {
      shopSlug: SHOP_SLUG,
      ownerSub: shop.ownerSub || null,
      slug: product.slug,
      name: product.name,
      description: product.description,
      price: PRICE,
      salePrice: null,
      stock: sizes.reduce((total, item) => total + item.stock, 0),
      sizes,
      color: product.color,
      colors: [product.color],
      tags: [...TAGS, colorTag(product.color)],
      categories: [CATEGORY.slug],
      images,
      published: true,
      updatedAt: now,
    };

    await db
      .collection("products")
      .updateOne(
        { shopSlug: SHOP_SLUG, slug: product.slug },
        { $set: fields, $setOnInsert: { createdAt: now } },
        { upsert: true },
      );

    console.log(`[goat] upserted ${product.name} (${images.length} image(s))`);
  }

  console.log(
    `[goat] Done. ${PRODUCTS.length} products in "${CATEGORY.name}".`,
  );
}

main()
  .catch((error) => {
    console.error(`[goat] Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
