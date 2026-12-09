import { createRequire } from "node:module";
import mongoose from "mongoose";

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

// Migration for the shop-scoping change: users who held the legacy global
// `vendor_admin` role but have no Shop document are locked out of /vendor (which
// is now scoped per shop). This gives each such user an owner shop so they can
// reach the vendor dashboard again. Dry-run by default; pass --apply to write.
const uri = process.env.MONGODB_URI;
const apply = process.argv.includes("--apply");

const MAX_SLUG_LENGTH = 60;

function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");

  return slug || "shop";
}

function shopName(user) {
  const name = String(user.name || "").trim();
  if (name) return name;

  const email = String(user.email || "").trim();
  if (email.includes("@")) return email.split("@")[0];

  return "My Shop";
}

async function uniqueSlug(shops, name) {
  const base = slugify(name);
  let slug = base;
  let suffix = 1;

  while (await shops.findOne({ slug }, { projection: { _id: 1 } })) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }

  return slug;
}

async function main() {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is required; configure it in secrets/secrets.json or the environment.",
    );
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  const db = mongoose.connection.db;
  const users = db.collection("users");
  const shops = db.collection("shops");

  const legacy = await users.find({ role: "vendor_admin" }).toArray();
  let created = 0;

  for (const user of legacy) {
    const existing = await shops.findOne(
      { $or: [{ ownerSub: user.sub }, { "members.sub": user.sub }] },
      { projection: { _id: 1 } },
    );

    if (existing) continue;

    const name = shopName(user);
    const slug = await uniqueSlug(shops, name);
    created += 1;

    console.log(
      `[backfill] ${user.email || user.sub} -> shop "${name}" (${slug})`,
    );

    if (!apply) continue;

    const now = new Date();
    await shops.insertOne({
      ownerSub: user.sub,
      name,
      slug,
      phone: "",
      category: "",
      description: "",
      address: "",
      coverPicture: "",
      profilePicture: "",
      status: "active",
      members: [{ sub: user.sub, role: "owner" }],
      createdAt: now,
      updatedAt: now,
    });
  }

  console.log(
    `[backfill] ${apply ? "Created" : "Would create"} ${created} shop(s) for ${legacy.length} legacy vendor_admin user(s).`,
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
