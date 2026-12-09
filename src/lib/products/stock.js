import mongoose from "mongoose";

import Product from "models/Product.model";

/**
 * Shared stock-discharge helpers, used by both the Stripe webhook (online
 * orders) and POS finalize (in-person sales) so the two never drift apart.
 *
 * Size lines decrement the exact size with an `$elemMatch` guard on stock;
 * size-less (legacy) products decrement the scalar total. Every decrement is
 * guarded so stock can never go negative under a race.
 *
 * The builder returns a descriptor per line carrying both the forward op and
 * the inverse op, so a partial failure can roll back exactly the lines that
 * applied. This module is server-only (imports mongoose + the Product model).
 */

function readQty(value) {
  const qty = Math.trunc(Number(value));

  return Number.isFinite(qty) && qty > 0 ? qty : 0;
}

// Builds one descriptor per decrementable line. Invalid ids and quantities are
// skipped, matching the webhook's previous inline behavior.
export function buildStockDecrements(items) {
  const decrements = [];

  for (const item of items || []) {
    const qty = readQty(item?.qty);

    if (!qty) continue;

    const productId = item?.productId;

    if (!mongoose.isValidObjectId(productId)) continue;

    const size = typeof item?.size === "string" ? item.size.trim() : "";

    if (size) {
      decrements.push({
        productId: String(productId),
        size,
        qty,
        op: {
          updateOne: {
            filter: {
              _id: productId,
              sizes: {
                $elemMatch: { size, stock: { $gte: qty } },
              },
            },
            update: { $inc: { "sizes.$.stock": -qty, stock: -qty } },
          },
        },
        rollback: {
          filter: { _id: productId, "sizes.size": size },
          update: { $inc: { "sizes.$.stock": qty, stock: qty } },
        },
      });
    } else {
      decrements.push({
        productId: String(productId),
        size: "",
        qty,
        op: {
          updateOne: {
            filter: { _id: productId, stock: { $gte: qty } },
            update: { $inc: { stock: -qty } },
          },
        },
        rollback: {
          filter: { _id: productId },
          update: { $inc: { stock: qty } },
        },
      });
    }
  }

  return decrements;
}

// Strict discharge for POS: applies each line in turn and rolls back the lines
// that already applied when any line fails its stock guard. Running line-by-line
// (instead of one `ordered: false` bulkWrite) is what lets us know exactly which
// decrements to undo; POS volumes are low so the extra round trips are cheap.
// Returns `{ ok: true, decrements }` or `{ ok: false, failed }`.
export async function applyStockDecrements(items) {
  const decrements = buildStockDecrements(items);
  const applied = [];

  try {
    for (const decrement of decrements) {
      const { filter, update } = decrement.op.updateOne;
      const result = await Product.updateOne(filter, update);
      const matched = result.matchedCount ?? result.modifiedCount ?? 0;

      if (matched > 0) {
        applied.push(decrement);
        continue;
      }

      await rollbackStockDecrements(applied);

      return {
        ok: false,
        failed: { productId: decrement.productId, size: decrement.size },
      };
    }
  } catch (error) {
    // A write failed partway (e.g. a transient DB error). Undo the lines that
    // already applied so a failed discharge cannot leak stock without a Sale.
    await rollbackStockDecrements(applied);
    throw error;
  }

  return { ok: true, decrements };
}

// Best-effort inverse of a set of applied decrements. Used both when a strict
// discharge fails partway and when a card capture fails after the Sale is
// written, so the stock is returned to the shop.
export async function rollbackStockDecrements(decrements) {
  for (const decrement of decrements || []) {
    try {
      const { filter, update } = decrement.rollback;
      await Product.updateOne(filter, update);
    } catch (error) {
      console.error(
        `[stock] Failed to roll back stock for ${decrement.productId}:`,
        error,
      );
    }
  }
}
