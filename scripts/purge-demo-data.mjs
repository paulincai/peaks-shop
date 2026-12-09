// Purge the live MongoDB of demo data: every shop and product except the one
// kept shop (`peaks-sports` by default), plus the demo transactional and
// catalog-support collections. Replaces the destructive "wipe everything" flow
// when only the demo fixtures should be removed from a real database.
//
// Usage:
//   node scripts/purge-demo-data.mjs --dry-run        # report what would happen, write nothing
//   node scripts/purge-demo-data.mjs --yes            # back up, then purge (destructive)
//   node scripts/purge-demo-data.mjs --yes --allow-remote   # same, for a non-localhost URI
//   node scripts/purge-demo-data.mjs --yes --confirm-financial   # also clear financial collections
//   node scripts/purge-demo-data.mjs --yes --confirm-users       # also delete demo user rows
//   node scripts/purge-demo-data.mjs --yes --no-backup      # skip the JSON backup
//   node scripts/purge-demo-data.mjs --keep-slug=peaks-sports
//   node scripts/purge-demo-data.mjs --uri=mongodb+srv://... --yes
//
// Deleting documents is destructive and requires --yes. Purging a non-local host
// additionally requires --allow-remote, and clearing the financial collections
// additionally requires --confirm-financial. The connection string comes from
// --uri, then MONGODB_URI (environment or secrets/secrets.json). A missing URI
// is an error: there is no local fallback.

import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_KEEP_SHOP_SLUG,
  DEMO_COLLECTIONS,
  FINANCIAL_COLLECTIONS,
  connectWithSrvRetry,
  describeUri,
  parseArgs,
  safeFileName,
} from "./seed/shared.mjs";

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

const mongoose = (await import("mongoose")).default;
const { BSON } = mongoose.mongo;

// Seeded demo accounts carry a `legacyId` (the template fixture id). Real users
// are provisioned at login by provisionUser and never get one, so this is the
// marker that separates fixtures from real accounts. Platform admins are always
// preserved even if a fixture ever carried the field.
const DEMO_USER_FILTER = {
  legacyId: { $ne: null },
  role: { $ne: "platform_admin" },
};

const args = parseArgs(process.argv.slice(2));
const dryRun = args.flags.has("dry-run");
const noBackup = args.flags.has("no-backup");
const confirmed = args.flags.has("yes") || args.flags.has("apply");
const allowRemote = args.flags.has("allow-remote");
const confirmFinancial = args.flags.has("confirm-financial");
const confirmUsers = args.flags.has("confirm-users");
const keepSlug = args.options["keep-slug"] || DEFAULT_KEEP_SHOP_SLUG;

const uri = args.options.uri || process.env.MONGODB_URI;

async function backupDatabase(db, stamp) {
  const dir = path.join(process.cwd(), ".seed-backups", `${stamp}-purge`);
  fs.mkdirSync(dir, { recursive: true });

  const names = (await db.listCollections().toArray()).map((c) => c.name);
  for (const name of names) {
    const docs = await db.collection(name).find().toArray();
    // Extended JSON keeps BSON types (ObjectId, Date, ...) so the backup can be
    // restored faithfully.
    fs.writeFileSync(
      path.join(dir, `${safeFileName(name)}.json`),
      BSON.EJSON.stringify(docs, { relaxed: false }),
    );
  }

  console.log(
    `[purge] Backed up ${names.length} collection(s) to ${path.relative(process.cwd(), dir)}`,
  );
  return dir;
}

// Resolve the shop to keep and the slugs of the shops being removed. Products
// are matched positively against the removed shop slugs, so a product whose link
// field is missing or unknown is preserved for manual review instead of deleted.
async function resolvePurgeScope(db) {
  const keepShop = await db.collection("shops").findOne({ slug: keepSlug });
  if (!keepShop) {
    throw new Error(
      `Keep shop with slug "${keepSlug}" not found; aborting without changes.`,
    );
  }

  const removedShopSlugs = (
    await db
      .collection("shops")
      .find({ slug: { $ne: keepSlug } }, { projection: { slug: 1 } })
      .toArray()
  )
    .map((shop) => shop.slug)
    .filter(Boolean);

  return {
    keepShop,
    removedShopSlugs,
    shopFilter: { slug: { $ne: keepSlug } },
    productFilter: { "shop.slug": { $in: removedShopSlugs } },
    productFilterKept: { "shop.slug": keepSlug },
  };
}

async function countOrphans(db) {
  // Products with no shop link at all; these are not tied to a removed shop, so
  // they are left in place and reported instead of being deleted.
  return db.collection("products").countDocuments({
    $or: [{ "shop.slug": { $exists: false } }, { "shop.slug": null }],
  });
}

async function main() {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is required; configure it in secrets/secrets.json or pass --uri.",
    );
  }

  const { isLocal, display } = describeUri(uri);

  console.log(`[purge] Target: ${display}`);
  console.log(`[purge] Mode: ${dryRun ? "dry-run" : "apply"}`);
  console.log(`[purge] Keep shop slug: ${keepSlug}`);

  if (!dryRun) {
    if (!confirmed) {
      throw new Error(
        "Refusing to delete documents without --yes. Use --dry-run to preview.",
      );
    }
    if (!isLocal && !allowRemote) {
      throw new Error(
        `Refusing to purge non-local host "${display}" without --allow-remote.`,
      );
    }
  }

  await connectWithSrvRetry(mongoose, uri);
  const db = mongoose.connection.db;

  const scope = await resolvePurgeScope(db);
  console.log(
    `[purge] Keeping shop ${keepKeepShopLabel(scope.keepShop)} (_id: ${scope.keepShop._id})`,
  );
  if (!scope.removedShopSlugs.length) {
    console.log("[purge] No other shops found to remove.");
  }

  // Demo user rows are only removed when the caller opts in with --confirm-users,
  // and never for identities still referenced by the kept shop (its owner and
  // members); deleting those would leave the kept shop with a dangling ownerSub.
  const retainedSubs = new Set();
  if (scope.keepShop?.ownerSub) retainedSubs.add(scope.keepShop.ownerSub);
  for (const member of scope.keepShop?.members || []) {
    if (member?.sub) retainedSubs.add(member.sub);
  }
  const demoUserFilter = retainedSubs.size
    ? { ...DEMO_USER_FILTER, sub: { $nin: [...retainedSubs] } }
    : DEMO_USER_FILTER;

  const financialNames = DEMO_COLLECTIONS.filter((name) =>
    FINANCIAL_COLLECTIONS.has(name),
  );

  if (dryRun) {
    console.log("[purge] Dry run: no changes written.");
    console.log("[purge] Planned deletions:");
    console.log(
      `  - shops: ${await db.collection("shops").countDocuments(scope.shopFilter)}`,
    );
    console.log(
      `  - products: ${await db.collection("products").countDocuments(scope.productFilter)}`,
    );
    const kept = await db
      .collection("products")
      .countDocuments(scope.productFilterKept);
    console.log(`  - products kept (shop.slug=${keepSlug}): ${kept}`);
    console.log("[purge] Planned clears:");
    for (const name of DEMO_COLLECTIONS) {
      const count = await db.collection(name).countDocuments({});
      const note =
        FINANCIAL_COLLECTIONS.has(name) && !confirmFinancial
          ? " (financial; needs --confirm-financial)"
          : "";
      console.log(`  - ${name}: ${count}${note}`);
    }
    const demoUsers = await db
      .collection("users")
      .countDocuments(demoUserFilter);
    const userNote = confirmUsers ? "" : " (needs --confirm-users)";
    console.log(`  - users (demo seeds): ${demoUsers}${userNote}`);
    console.log("[purge] Dry run complete.");
    return;
  }

  if (!noBackup) {
    await backupDatabase(db, new Date().toISOString().replace(/[:.]/g, "-"));
  }

  console.log("[purge] Deleting:");
  const shopResult = await db.collection("shops").deleteMany(scope.shopFilter);
  console.log(`  - shops: deleted ${shopResult.deletedCount}`);

  const productResult = await db
    .collection("products")
    .deleteMany(scope.productFilter);
  console.log(`  - products: deleted ${productResult.deletedCount}`);

  const orphans = await countOrphans(db);

  console.log("[purge] Clearing:");
  let skippedFinancial = 0;
  for (const name of DEMO_COLLECTIONS) {
    if (FINANCIAL_COLLECTIONS.has(name) && !confirmFinancial) {
      skippedFinancial += 1;
      console.log(`  - ${name}: skipped (financial; pass --confirm-financial)`);
      continue;
    }
    const result = await db.collection(name).deleteMany({});
    console.log(`  - ${name}: deleted ${result.deletedCount}`);
  }

  let skippedUsers = false;
  if (confirmUsers) {
    const userResult = await db
      .collection("users")
      .deleteMany(demoUserFilter);
    console.log(`  - users (demo seeds): deleted ${userResult.deletedCount}`);
  } else {
    skippedUsers = true;
    console.log("  - users (demo seeds): skipped (pass --confirm-users)");
  }

  if (skippedFinancial) {
    console.warn(
      `[purge] Skipped ${skippedFinancial} financial collection(s); re-run with --confirm-financial to clear them.`,
    );
  }
  if (skippedUsers) {
    console.warn(
      "[purge] Skipped demo user rows; re-run with --confirm-users to delete them.",
    );
  }
  if (orphans) {
    console.warn(
      `[purge] ${orphans} product(s) with no shop link were left in place for review.`,
    );
  }

  console.log(`[purge] Done. Kept shop "${keepSlug}".`);
}

function keepKeepShopLabel(shop) {
  return shop.name ? `"${shop.name}"` : `"${shop.slug}"`;
}

main()
  .catch(async (error) => {
    console.error(`[purge] Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
