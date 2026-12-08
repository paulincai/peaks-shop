import { SHOP_MEMBER_ROLES } from "lib/auth/roles";
import connectDB from "lib/mongodb";
import Shop from "models/Shop.model";

const MAX_SLUG_LENGTH = 60;
const MAX_SLUG_ATTEMPTS = 5;

export function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");

  return slug || "shop";
}

export async function generateUniqueSlug(name) {
  await connectDB();

  const base = slugify(name);
  let slug = base;
  let suffix = 1;

  while (await Shop.exists({ slug })) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }

  return slug;
}

export async function createShop({
  ownerSub,
  name,
  phone,
  category,
  description,
  address,
  coverPicture,
  profilePicture,
}) {
  if (!ownerSub) throw new Error("createShop requires ownerSub");

  // generateUniqueSlug is a check-then-insert, so two concurrent creates of the
  // same name can both pass the check. The unique index rejects the loser; retry
  // with the next available suffix instead of failing the request.
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = await generateUniqueSlug(name);

    try {
      return await Shop.create({
        ownerSub,
        name,
        slug,
        phone: phone || "",
        category: category || "",
        description: description || "",
        address: address || "",
        coverPicture: coverPicture || "",
        profilePicture: profilePicture || "",
        members: [{ sub: ownerSub, role: SHOP_MEMBER_ROLES.OWNER }],
      });
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }

  const conflict = new Error("Could not allocate a unique shop slug");
  conflict.code = 11000;
  throw conflict;
}

// Applies an already-validated patch to a shop's editable profile fields and
// returns the updated document. Callers clear undefined values first so a
// partial update never blanks a field the request did not include.
export async function updateShopSettings(slug, fields) {
  if (!slug) return null;

  await connectDB();

  const $set = {};
  for (const [key, value] of Object.entries(fields || {})) {
    if (value !== undefined) $set[key] = value;
  }

  if (Object.keys($set).length === 0) {
    return Shop.findOne({ slug }).lean();
  }

  return Shop.findOneAndUpdate(
    { slug },
    { $set },
    { new: true, runValidators: true },
  ).lean();
}

// Returns the user's relationship to a shop, preferring a shop they own over one
// they were only added to, so an owner always resolves as OWNER. A single
// bounded aggregation picks one match and projects only the fields callers use,
// so a user with many shops does not load every full document on the login path.
export async function getShopMembership(sub) {
  if (!sub) return null;

  await connectDB();

  const [shop] = await Shop.aggregate([
    { $match: { $or: [{ ownerSub: sub }, { "members.sub": sub }] } },
    { $addFields: { _owned: { $eq: ["$ownerSub", sub] } } },
    { $sort: { _owned: -1, createdAt: 1 } },
    { $limit: 1 },
    { $project: { ownerSub: 1, slug: 1, name: 1, members: 1 } },
  ]);

  if (!shop) return null;

  if (shop.ownerSub === sub) return { shop, role: SHOP_MEMBER_ROLES.OWNER };

  const member = (shop.members || []).find((entry) => entry.sub === sub);

  return { shop, role: member?.role || SHOP_MEMBER_ROLES.STAFF };
}

// Only owners and admins may use the vendor dashboard; plain staff may be
// listed on a shop but cannot manage it. Single source of truth for that rule.
export function canManageShop(role) {
  return (
    role === SHOP_MEMBER_ROLES.OWNER || role === SHOP_MEMBER_ROLES.ADMIN
  );
}

// Vendor-dashboard access comes from owning or administering a shop, not from
// being plain staff. Kept in one place so the login callback and the
// shop-creation route cannot drift apart.
export async function getVendorMembership(sub) {
  const membership = await getShopMembership(sub);

  if (!membership || !canManageShop(membership.role)) return null;

  return membership;
}

export async function getShopBySlug(slug) {
  if (!slug) return null;

  await connectDB();

  return Shop.findOne({ slug }).lean();
}

// Resolves a user's relationship to one concrete shop. Returns null when the
// user is neither the owner nor listed in members, so callers can treat
// "no role" and "unknown shop" the same way.
export function resolveShopRole(shop, sub) {
  if (!shop || !sub) return null;

  if (shop.ownerSub === sub) return SHOP_MEMBER_ROLES.OWNER;

  const member = (shop.members || []).find((entry) => entry.sub === sub);

  if (!member) return null;

  return member.role || SHOP_MEMBER_ROLES.STAFF;
}

// The compact shop context stored in the session, used only to point the user at
// the shop they were last working in. It is a hint: the vendor layout always
// re-resolves the shop from the URL and re-checks membership against the DB.
export function toSessionShop(shop, role) {
  if (!shop || !role) return null;

  return {
    id: String(shop._id || shop.id),
    slug: shop.slug,
    name: shop.name,
    role,
  };
}

