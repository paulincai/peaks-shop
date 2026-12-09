import mongoose from "mongoose";

import { cleanString } from "lib/sanitize";
import connectDB from "lib/mongodb";
import Address from "models/Address.model";

// Bounds for the delivery address fields accepted from the checkout form. They
// match the longest plausible value the UI can render without wrapping the
// address card, and they double as the trust boundary for the address API.
export const ADDRESS_FIELD_LIMITS = {
  name: 120,
  phone: 40,
  street1: 200,
  street2: 200,
  city: 120,
  state: 120,
  country: 120,
  zip: 20,
  title: 80,
};

const REQUIRED_FIELDS = ["name", "phone", "street1", "city", "country"];

// Normalizes a create/update payload into the fields the storefront renders.
// The checkout dialog already requires these values, but the route is directly
// reachable so the same required set is enforced here.
export function normalizeAddressInput(body) {
  if (!body || typeof body !== "object") return { error: "invalid_request" };

  const fields = {
    name: cleanString(body.name, ADDRESS_FIELD_LIMITS.name),
    phone: cleanString(body.phone, ADDRESS_FIELD_LIMITS.phone),
    // Older seeded addresses store the first line as `street`; accept both so a
    // legacy document can be edited without losing its street line.
    street1: cleanString(
      body.street1 ?? body.street,
      ADDRESS_FIELD_LIMITS.street1,
    ),
    street2: cleanString(body.street2, ADDRESS_FIELD_LIMITS.street2),
    city: cleanString(body.city, ADDRESS_FIELD_LIMITS.city),
    state: cleanString(body.state, ADDRESS_FIELD_LIMITS.state),
    country: cleanString(body.country, ADDRESS_FIELD_LIMITS.country),
    zip: cleanString(body.zip, ADDRESS_FIELD_LIMITS.zip),
    title: cleanString(body.title, ADDRESS_FIELD_LIMITS.title),
  };

  for (const field of REQUIRED_FIELDS) {
    if (!fields[field]) return { error: `${field}_required` };
  }

  return { fields };
}

// Single shape shared by the checkout page, the address API, and the address
// dialog, so a raw Mongo document never reaches the UI. `name` falls back to
// the legacy `title` and `street1` to `street` for documents written by the
// old template seed.
export function toCheckoutAddress(doc) {
  if (!doc) return null;

  return {
    id: String(doc._id ?? doc.id ?? ""),
    name: cleanString(doc.name ?? doc.title, ADDRESS_FIELD_LIMITS.name),
    phone: cleanString(doc.phone, ADDRESS_FIELD_LIMITS.phone),
    street1: cleanString(
      doc.street1 ?? doc.street,
      ADDRESS_FIELD_LIMITS.street1,
    ),
    street2: cleanString(doc.street2, ADDRESS_FIELD_LIMITS.street2),
    city: cleanString(doc.city, ADDRESS_FIELD_LIMITS.city),
    state: cleanString(doc.state, ADDRESS_FIELD_LIMITS.state),
    country: cleanString(doc.country, ADDRESS_FIELD_LIMITS.country),
    zip: cleanString(doc.zip, ADDRESS_FIELD_LIMITS.zip),
    title: cleanString(doc.title, ADDRESS_FIELD_LIMITS.title),
  };
}

// Addresses written by this app carry `ownerSub`. The identity provider subject
// also appears as `legacyId` on older user documents, and the template seed
// nested the owner under `user.id`, so match every known shape when listing.
function ownerFilter(sub, user) {
  const filters = [{ ownerSub: sub }, { userId: sub }, { "user.sub": sub }];

  const legacyId = user?.legacyId || user?.id;

  if (legacyId) {
    filters.push({ "user.id": String(legacyId) });
  }

  return { $or: filters };
}

export async function listUserAddresses(sub, user) {
  if (!sub) return [];

  await connectDB();

  const docs = await Address.find(ownerFilter(sub, user))
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  return docs.map(toCheckoutAddress);
}

export async function createUserAddress(sub, user, input) {
  if (!sub) throw new Error("createUserAddress requires a sub");

  const normalized = normalizeAddressInput(input);

  if (normalized.error) {
    const error = new Error(normalized.error);
    error.code = normalized.error;
    throw error;
  }

  await connectDB();

  const legacyId = user?.legacyId || user?.id || sub;
  const doc = await Address.create({
    ownerSub: sub,
    userId: sub,
    user: {
      sub,
      id: String(legacyId),
      email: user?.email || "",
      name: user?.name || "",
    },
    ...normalized.fields,
  });

  return toCheckoutAddress(doc.toObject());
}

export async function updateUserAddress(sub, user, id, input) {
  if (!sub) throw new Error("updateUserAddress requires a sub");
  if (!mongoose.isValidObjectId(id)) return null;

  const normalized = normalizeAddressInput(input);

  if (normalized.error) {
    const error = new Error(normalized.error);
    error.code = normalized.error;
    throw error;
  }

  await connectDB();

  const doc = await Address.findOneAndUpdate(
    { _id: id, ...ownerFilter(sub, user) },
    { $set: normalized.fields },
    { new: true },
  ).lean();

  return toCheckoutAddress(doc);
}

export async function deleteUserAddress(sub, user, id) {
  if (!sub) throw new Error("deleteUserAddress requires a sub");
  if (!mongoose.isValidObjectId(id)) return false;

  await connectDB();

  const result = await Address.deleteOne({
    _id: id,
    ...ownerFilter(sub, user),
  });

  return result.deletedCount > 0;
}
