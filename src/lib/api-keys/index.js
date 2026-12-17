import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";

import connectDB from "lib/mongodb";
import { getShopBySlug } from "lib/shops";
import ApiKey from "models/ApiKey.model";

/**
 * Server-only shop API key management: issue, list, revoke and authenticate
 * the named read-only keys used by `/api/v1/shop/*`. Plaintext tokens are
 * returned exactly once from `createShopApiKey` and never stored or logged.
 */

export const API_KEY_SCOPES = ["read:sales", "read:inventory"];
export const DEFAULT_API_KEY_SCOPES = [...API_KEY_SCOPES];

const TOKEN_PATTERN = /^pks_([a-f0-9]{8})_([A-Za-z0-9_-]{20,})$/;
const LAST_USED_THROTTLE_MS = 60 * 1000;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function toIso(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toClientApiKey(doc) {
  return {
    id: String(doc?._id || doc?.id || ""),
    name: doc?.name || "",
    shopSlug: doc?.shopSlug || "",
    prefix: doc?.prefix || "",
    scopes: Array.isArray(doc?.scopes) ? doc.scopes : [],
    createdBySub: doc?.createdBySub || "",
    createdByName: doc?.createdByName || "",
    lastUsedAt: toIso(doc?.lastUsedAt),
    revokedAt: toIso(doc?.revokedAt),
    expiresAt: toIso(doc?.expiresAt),
    createdAt: toIso(doc?.createdAt),
    expired:
      Boolean(doc?.expiresAt) &&
      new Date(doc.expiresAt).getTime() <= Date.now(),
  };
}

function normalizeScopes(scopes) {
  if (scopes === undefined || scopes === null) return DEFAULT_API_KEY_SCOPES;

  if (!Array.isArray(scopes)) return null;

  const cleaned = [];
  for (const scope of scopes) {
    if (typeof scope !== "string" || !API_KEY_SCOPES.includes(scope)) {
      return null;
    }
    if (!cleaned.includes(scope)) cleaned.push(scope);
  }

  return cleaned.length > 0 ? cleaned : null;
}

export async function createShopApiKey({
  shopSlug,
  name,
  scopes,
  expiresAt,
  createdBy,
} = {}) {
  if (!shopSlug) return { error: "shop_required" };

  const cleanName = typeof name === "string" ? name.trim() : "";

  if (!cleanName) return { error: "name_required" };

  if (cleanName.length > 80) return { error: "name_too_long" };

  const resolvedScopes = normalizeScopes(scopes);

  if (!resolvedScopes) return { error: "invalid_scopes" };

  let expires = null;

  if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "") {
    expires = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);

    if (Number.isNaN(expires.getTime())) return { error: "expires_at_invalid" };
    if (expires.getTime() <= Date.now()) {
      return { error: "expires_at_invalid" };
    }
  }

  await connectDB();

  const prefix = randomBytes(4).toString("hex");
  const secret = randomBytes(32).toString("base64url");
  const key = `pks_${prefix}_${secret}`;

  const doc = await ApiKey.create({
    name: cleanName,
    shopSlug,
    prefix,
    keyHash: hashToken(key),
    scopes: resolvedScopes,
    createdBySub: createdBy?.sub || "",
    createdByName: createdBy?.name || "",
    lastUsedAt: null,
    revokedAt: null,
    expiresAt: expires,
  });

  return { apiKey: toClientApiKey(doc), key };
}

export async function listShopApiKeys(shopSlug) {
  if (!shopSlug) return [];

  await connectDB();

  const keys = await ApiKey.find({ shopSlug })
    .sort({ createdAt: -1 })
    .lean();

  return keys.map(toClientApiKey);
}

export async function revokeShopApiKey(shopSlug, id) {
  if (!shopSlug) return { error: "shop_required", status: 400 };
  if (!id || !mongoose.isValidObjectId(id)) {
    return { error: "not_found", status: 404 };
  }

  await connectDB();

  const existing = await ApiKey.findOne({ _id: id, shopSlug });

  if (!existing) return { error: "not_found", status: 404 };

  if (!existing.revokedAt) {
    existing.revokedAt = new Date();
    await existing.save();
  }

  return { apiKey: toClientApiKey(existing) };
}

function extractToken(request) {
  const authorization = request.headers.get("authorization");

  if (authorization) {
    const match = authorization.match(/^Bearer\s+(.+)$/i);

    if (match && match[1]) return match[1].trim();
  }

  const headerKey = request.headers.get("x-api-key");

  if (headerKey && headerKey.trim()) return headerKey.trim();

  return "";
}

// The shop is derived exclusively from the presented key, never from a query
// or body `shopSlug`, so one shop's key can never read another shop's data.
export async function authenticateShopApiKey(request) {
  const token = extractToken(request);

  if (!token) return { error: "unauthorized", status: 401 };

  if (!TOKEN_PATTERN.test(token)) {
    return { error: "invalid_api_key", status: 401 };
  }

  await connectDB();

  const keyDoc = await ApiKey.findOne({ keyHash: hashToken(token) }).lean();

  if (!keyDoc) return { error: "invalid_api_key", status: 401 };

  if (keyDoc.revokedAt) return { error: "api_key_revoked", status: 403 };

  if (keyDoc.expiresAt && new Date(keyDoc.expiresAt).getTime() <= Date.now()) {
    return { error: "api_key_expired", status: 403 };
  }

  const shop = await getShopBySlug(keyDoc.shopSlug);

  if (!shop) return { error: "shop_not_found", status: 403 };

  if (shop.status !== "active") return { error: "shop_suspended", status: 403 };

  const lastUsedMs = keyDoc.lastUsedAt
    ? new Date(keyDoc.lastUsedAt).getTime()
    : 0;

  if (!lastUsedMs || Date.now() - lastUsedMs > LAST_USED_THROTTLE_MS) {
    ApiKey.updateOne(
      { _id: keyDoc._id },
      { $set: { lastUsedAt: new Date() } },
    ).catch(() => {});
  }

  return { shop, key: toClientApiKey(keyDoc) };
}
