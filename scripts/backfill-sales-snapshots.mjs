import { createRequire } from "node:module";
import mongoose from "mongoose";

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

// Best-effort snapshot backfill for sale lines created before `shopSlug` and
// `listPrice` were captured:
//   - Order.items.shopSlug <- Product.shopSlug (when the product still exists)
//   - Order.items.listPrice / Sale.items.listPrice <- the product's current
//     `price` when it is greater than the paid unit price, else the paid price.
// Historical discounts are therefore approximate; sales after the migration are
// exact snapshots. Dry-run by default; pass --apply to write.
const uri = process.env.MONGODB_URI;
const apply = process.argv.includes("--apply");
const BATCH_SIZE = 500;

function isMissing(value) {
  return value === undefined || value === null;
}

function paidPrice(item) {
  const price = Number(item?.price ?? item?.unitPrice);
  return Number.isFinite(price) ? price : 0;
}

function resolveListPrice(item, product) {
  const paid = paidPrice(item);
  const shelf = Number(product?.price);
  if (Number.isFinite(shelf) && shelf > paid) return shelf;
  return paid;
}

async function backfillOrderItems(db, productsById, stats) {
  const orders = db.collection("orders");
  const cursor = orders.find({
    $or: [
      { "items.shopSlug": { $exists: false } },
      { "items.shopSlug": "" },
      { "items.listPrice": { $exists: false } },
      { "items.listPrice": null },
    ],
  });

  let pending = [];
  const flush = async () => {
    if (pending.length === 0) return;
    if (apply) {
      await orders.bulkWrite(
        pending.map(({ _id, items }) => ({
          updateOne: { filter: { _id }, update: { $set: { items } } },
        })),
        { ordered: false },
      );
    }
    pending = [];
  };

  for await (const order of cursor) {
    let changed = false;
    const items = (order.items || []).map((raw) => {
      const item = { ...raw };
      const product = productsById.get(String(item.productId));

      if (!item.shopSlug && product?.shopSlug) {
        item.shopSlug = product.shopSlug;
        changed = true;
      }

      if (isMissing(item.listPrice)) {
        item.listPrice = resolveListPrice(item, product);
        changed = true;
      }

      return item;
    });

    if (!changed) continue;
    stats.orders += 1;
    pending.push({ _id: order._id, items });
    if (pending.length >= BATCH_SIZE) await flush();
  }

  await flush();
}

async function backfillSaleItems(db, productsById, stats) {
  const sales = db.collection("sales");
  const cursor = sales.find({
    $or: [
      { "items.listPrice": { $exists: false } },
      { "items.listPrice": null },
    ],
  });

  let pending = [];
  const flush = async () => {
    if (pending.length === 0) return;
    if (apply) {
      await sales.bulkWrite(
        pending.map(({ _id, items }) => ({
          updateOne: { filter: { _id }, update: { $set: { items } } },
        })),
        { ordered: false },
      );
    }
    pending = [];
  };

  for await (const sale of cursor) {
    let changed = false;
    const items = (sale.items || []).map((raw) => {
      const item = { ...raw };
      if (!isMissing(item.listPrice)) return item;

      const product = productsById.get(String(item.productId));
      item.listPrice = resolveListPrice(item, product);
      changed = true;
      return item;
    });

    if (!changed) continue;
    stats.sales += 1;
    pending.push({ _id: sale._id, items });
    if (pending.length >= BATCH_SIZE) await flush();
  }

  await flush();
}

async function main() {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is required; configure it in secrets/secrets.json or the environment.",
    );
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  const db = mongoose.connection.db;
  const products = await db
    .collection("products")
    .find({}, { projection: { shopSlug: 1, price: 1 } })
    .toArray();
  const productsById = new Map(
    products.map((product) => [String(product._id), product]),
  );

  const stats = { orders: 0, sales: 0 };

  await backfillOrderItems(db, productsById, stats);
  await backfillSaleItems(db, productsById, stats);

  console.log(
    `[backfill] ${apply ? "Updated" : "Would update"} ${stats.orders} order(s) and ${stats.sales} sale(s) for snapshot fields.`,
  );

  if (!apply) {
    console.log("[backfill] Dry run. Re-run with --apply to write changes.");
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(`[backfill] Failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
