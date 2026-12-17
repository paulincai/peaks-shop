import { cleanString } from "lib/sanitize";
import {
  MAX_NOTE_LENGTH,
  SALE_CHARGE_METHODS,
} from "lib/sales/constants";

/**
 * POS sale input validation and the client-safe sale projection, shared by the
 * POS page-views and the /api/pos routes. This module must stay dependency-free
 * (no mongoose, no models) so client components can import it.
 *
 * The routes hand-roll validation and return these stable error codes; the POS
 * UI maps them to messages, mirroring lib/products/fields.js.
 */

export const MAX_POS_ITEMS = 100;
export const MAX_POS_QTY = 999;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_SIZE_LABEL = 16;
export const MAX_COLOR_LABEL = 40;

// ObjectIds are 24 hex chars. Checking the shape here keeps this module free of
// a mongoose import while still rejecting obviously malformed product ids.
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Normalizes `body.items` into `{ productId, qty, size, color }` lines or an
// error code. Quantities are capped per line; totals are only checked against
// stock server-side after duplicate lines are merged.
export function normalizePosLines(items) {
  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > MAX_POS_ITEMS
  ) {
    return { error: "invalid_items" };
  }

  const lines = [];

  for (const item of items) {
    const productId = cleanString(item?.productId ?? item?.id, 64);

    if (!OBJECT_ID_PATTERN.test(productId)) return { error: "invalid_items" };

    const qty = Math.trunc(Number(item?.qty));

    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_POS_QTY) {
      return { error: "invalid_qty" };
    }

    lines.push({
      productId: productId.toLowerCase(),
      qty,
      size: cleanString(item?.size, MAX_SIZE_LABEL),
      color: cleanString(item?.color, MAX_COLOR_LABEL),
    });
  }

  return { lines };
}

export function normalizeChargeMethod(value) {
  const method = typeof value === "string" ? value.trim().toLowerCase() : "";

  return SALE_CHARGE_METHODS.includes(method) ? method : null;
}

// Returns `{ email }` (empty string when omitted) or `{ error }` for a malformed
// address so a bad receipt email never blocks a valid sale silently.
export function normalizeCustomerEmail(value) {
  if (value === undefined || value === null || value === "") {
    return { email: "" };
  }

  const email = typeof value === "string" ? value.trim() : "";

  if (!email) return { email: "" };

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { error: "invalid_email" };
  }

  return { email };
}

// Validates the free-text note. Giveaways require one (enforced by
// normalizeSaleInput); normal sales may leave it blank. Overlong notes are
// rejected instead of truncated so the stored description stays faithful.
export function normalizeSaleNote(value) {
  if (value === undefined || value === null || value === "") {
    return { note: "" };
  }

  if (typeof value !== "string") return { error: "invalid_note" };

  const note = value.trim();

  if (note.length > MAX_NOTE_LENGTH) return { error: "note_too_long" };

  return { note };
}

// Validates a full sale body. `requireMethod` is false for the card intent and
// finalize routes, whose method is implicit.
export function normalizeSaleInput(body, { requireMethod = true } = {}) {
  const linesResult = normalizePosLines(body?.items);

  if (linesResult.error) return linesResult;

  const emailResult = normalizeCustomerEmail(body?.customerEmail);

  if (emailResult.error) return emailResult;

  const noteResult = normalizeSaleNote(body?.note);

  if (noteResult.error) return noteResult;

  let chargeMethod = null;

  if (requireMethod) {
    chargeMethod = normalizeChargeMethod(body?.chargeMethod);

    if (!chargeMethod) return { error: "invalid_method" };

    if (chargeMethod === "giveaway" && !noteResult.note) {
      return { error: "note_required" };
    }
  }

  return {
    lines: linesResult.lines,
    chargeMethod,
    customerEmail: emailResult.email,
    note: noteResult.note,
  };
}

// Collapses duplicate product/color/size lines into one with the summed
// quantity, matching the checkout cart's merge rule so the summed quantity is
// validated against stock exactly once.
export function mergePosLines(lines) {
  const byKey = new Map();

  for (const line of lines || []) {
    const key = `${line.productId}::${line.color}::${line.size}`;
    const existing = byKey.get(key);

    if (existing) {
      existing.qty += line.qty;
    } else {
      byKey.set(key, { ...line });
    }
  }

  return [...byKey.values()];
}

function toIso(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// The plain, serializable sale handed to client components. `amount`/`subtotal`
// are minor units; item `unitPrice` is major units, matching the stored shape.
export function toClientSale(sale) {
  const id = String(sale?._id || sale?.id || "");

  return {
    id,
    // Short human-friendly reference for the confirmation and history list.
    number: id ? id.slice(-8).toUpperCase() : "",
    shopSlug: sale?.shopSlug || "",
    status: sale?.status || "paid",
    channel: sale?.channel || "pos",
    chargeMethod: sale?.chargeMethod || "cash",
    currency: sale?.currency || "",
    amount: Number(sale?.amount) || 0,
    subtotal: Number(sale?.subtotal) || 0,
    items: (sale?.items || []).map((item) => ({
      productId: String(item?.productId || ""),
      title: item?.title || "",
      sku: item?.sku || "",
      listPrice:
        item?.listPrice === null || item?.listPrice === undefined
          ? null
          : Number(item.listPrice) || 0,
      unitPrice: Number(item?.unitPrice) || 0,
      qty: Number(item?.qty) || 0,
      color: item?.color || "",
      size: item?.size || "",
    })),
    customerEmail: sale?.customerEmail || "",
    note: sale?.note || "",
    createdAt: toIso(sale?.createdAt),
    finalizedAt: toIso(sale?.finalizedAt),
  };
}
