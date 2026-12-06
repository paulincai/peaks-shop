// Seed the configured MongoDB database from the template's static seed data and
// reset the layout/store configuration into a collection.
//
// This replaces the hardcoded demo data under src/data and the in-memory mock
// server under src/__server__/__db__ with real MongoDB collections so the app can
// be backed by the database instead of the axios mock adapter.
//
// Usage:
//   node scripts/seed.mjs --dry-run      # report what would happen, write nothing
//   node scripts/seed.mjs --yes          # back up, empty, then seed (destructive)
//   node scripts/seed.mjs --yes --allow-remote   # same, for a non-localhost URI
//   node scripts/seed.mjs --yes --no-backup      # skip the JSON backup
//   node scripts/seed.mjs --yes --keep           # do not empty existing collections
//   node scripts/seed.mjs --yes --only=products,shops
//   node scripts/seed.mjs --uri=mongodb://127.0.0.1:27017/bazaar --yes
//
// Emptying the database is destructive and requires --yes. Seeding a non-local
// host additionally requires --allow-remote, so a routine dev invocation cannot
// silently wipe a remote/production cluster. The connection string comes from
// --uri, then MONGODB_URI (env or secrets/secrets.json), then the local default.
// In production MONGODB_URI is required, matching src/lib/mongodb.js.

import { register, registerHooks, createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";

import { resolve as aliasResolve } from "./seed/alias-loader.mjs";

// The static data files import via the Next.js `data/*` alias; teach Node the
// same mapping before any data module is loaded. registerHooks (Node 22.15+)
// runs in-thread and avoids a deprecation warning; fall back to register.
if (typeof registerHooks === "function") {
  registerHooks({ resolve: aliasResolve });
} else {
  register("./seed/alias-loader.mjs", import.meta.url);
}

const require = createRequire(import.meta.url);
require("./load-secrets.cjs").loadSecrets();

const mongoose = (await import("mongoose")).default;
const { BSON } = mongoose.mongo;

const FALLBACK_URI = "mongodb://127.0.0.1:27017/bazaar";
const PUBLIC_DNS = ["8.8.8.8", "1.1.1.1"];
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "0.0.0.0"]);

const args = parseArgs(process.argv.slice(2));
const dryRun = args.flags.has("dry-run");
const keep = args.flags.has("keep");
const noBackup = args.flags.has("no-backup");
const confirmed = args.flags.has("yes") || args.flags.has("apply");
const allowRemote = args.flags.has("allow-remote");
const only = args.options.only
  ? new Set(
      String(args.options.only)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    )
  : null;

const uri = args.options.uri || process.env.MONGODB_URI || FALLBACK_URI;
const now = new Date();

function parseArgs(argv) {
  const flags = new Set();
  const options = {};
  for (const arg of argv) {
    if (arg.startsWith("--")) {
      const [key, value] = arg.slice(2).split("=");
      if (value === undefined) flags.add(key);
      else options[key] = value;
    }
  }
  return { flags, options };
}

function fullName(name) {
  if (!name) return "";
  if (typeof name === "string") return name;
  return [name.firstName, name.lastName].filter(Boolean).join(" ").trim();
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dedupeBy(items, keyOf) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = keyOf(item);
    if (key == null || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function load(rel) {
  return import(new URL(rel, import.meta.url).href);
}

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

// Seed data embeds mock user credentials in many places (users, product shops,
// blogs, tickets, addresses, orders). Drop every `password` field so no plaintext
// credentials are written to the database, while preserving Dates/ObjectIds.
function stripPasswords(value) {
  if (Array.isArray(value)) return value.map(stripPasswords);
  if (!isPlainObject(value)) return value;

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (key === "password") continue;
    out[key] = stripPasswords(val);
  }
  return out;
}

async function connect() {
  try {
    return await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 });
  } catch (error) {
    // Some resolvers answer Atlas `mongodb+srv` SRV lookups with a response
    // c-ares rejects (EBADRESP). Retry once through public resolvers.
    const srvIssue =
      uri.startsWith("mongodb+srv") &&
      /querySrv|EBADRESP|SRV|ENOTFOUND|ETIMEOUT|ESERVFAIL/i.test(error.message);
    if (!srvIssue) throw error;
    dns.setServers(PUBLIC_DNS);
    console.warn(
      `[seed] SRV lookup failed (${error.message}); retrying via ${PUBLIC_DNS.join(", ")}`,
    );
    return mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  }
}

// --- dataset builders -------------------------------------------------------

async function buildDatasets() {
  const [
    navbarNavigationModule,
    navigations,
    categoriesMegaMenu,
    productVariants,
    fashion3,
    fashion3Categories,
    relatedProductsData,
    sales,
    shopsModule,
    usersRaw,
    addressRaw,
    ordersRaw,
    cartRaw,
    ticketRaw,
    productsData,
    vendor,
    dashboardBrands,
    dashboardCategories,
    dashboardCustomers,
    dashboardData,
    dashboardEarningHistory,
    dashboardOrders,
    dashboardPackagePayments,
    dashboardPayoutRequests,
    dashboardPayouts,
    dashboardPlatformSummary,
    dashboardProducts,
    dashboardRefundRequests,
    dashboardReviews,
    dashboardSellers,
    layoutData,
  ] = await Promise.all([
    load("../src/data/navbarNavigation.js"),
    load("../src/data/navigations.js"),
    load("../src/data/categoriesMegaMenu.js"),
    load("../src/data/product-variants.js"),
    load("../src/__server__/__db__/fashion-3/data.js"),
    load("../src/__server__/__db__/fashion-3/categories.js"),
    load("../src/__server__/__db__/related-products/data.js"),
    load("../src/__server__/__db__/sales/data.js"),
    load("../src/__server__/__db__/shop/data.js"),
    load("../src/__server__/__db__/users/data.js"),
    load("../src/__server__/__db__/address/data.js"),
    load("../src/__server__/__db__/orders/data.js"),
    load("../src/__server__/__db__/cart/data.js"),
    load("../src/__server__/__db__/ticket/data.js"),
    load("../src/__server__/__db__/products/data.js"),
    load("../src/__server__/__db__/vendor/data.js"),
    load("../src/__server__/__db__/dashboard/brand.js"),
    load("../src/__server__/__db__/dashboard/categories.js"),
    load("../src/__server__/__db__/dashboard/customers.js"),
    load("../src/__server__/__db__/dashboard/data.js"),
    load("../src/__server__/__db__/dashboard/earning-history.js"),
    load("../src/__server__/__db__/dashboard/orders.js"),
    load("../src/__server__/__db__/dashboard/package-payments.js"),
    load("../src/__server__/__db__/dashboard/payout-requests.js"),
    load("../src/__server__/__db__/dashboard/payouts.js"),
    load("../src/__server__/__db__/dashboard/platform-summary.js"),
    load("../src/__server__/__db__/dashboard/products.js"),
    load("../src/__server__/__db__/dashboard/refundRequests.js"),
    load("../src/__server__/__db__/dashboard/reviews.js"),
    load("../src/__server__/__db__/dashboard/sellers.js"),
    load("../src/__server__/__db__/layout/data.js"),
  ]);

  const navbarNavigation = navbarNavigationModule.default;
  const shopsRaw = shopsModule.default;

  const products = productsData.uniqueProducts;
  const relatedProducts = relatedProductsData.relatedProducts;
  const frequentlyBought = relatedProductsData.frequentlyBoughtData;

  // Collect every user embedded in the seed data (shops, products, blogs,
  // tickets, orders, addresses) plus the standalone user list, so the users
  // collection matches what the rest of the data references.
  const userSources = [
    ...usersRaw.users,
    ...shopsRaw.map((shop) => shop.user),
    ...products.map((product) => product.shop?.user),
    ...fashion3.blogs.map((blog) => blog.user),
    ...fashion3.blogs.map((blog) => blog.shop?.user),
    ...ticketRaw.ticketList.map((ticket) => ticket.user),
    ...ordersRaw.orders.map((order) => order.users),
    ...addressRaw.addressList.map((address) => address.user),
  ];
  const rawUsers = dedupeBy(
    userSources.filter(Boolean),
    (user) => user.id || user.email,
  );

  const userSub = new Map();
  const users = rawUsers.map((user) => {
    const sub = user.sub || user.id || `seed:user:${user.email}`;
    userSub.set(user.id || user.email, sub);
    return {
      sub,
      email: user.email || "",
      name: fullName(user.name),
      role: "customer",
      avatar: user.avatar || "",
      phone: user.phone || "",
      dateOfBirth: toDate(user.dateOfBirth),
      verified: Boolean(user.verified),
      legacyId: user.id || null,
      createdAt: now,
      updatedAt: now,
    };
  });

  const subFor = (user) => (user ? userSub.get(user.id || user.email) : null);

  // Shops: prefer the dedicated shop list, then any shop embedded in products
  // that is not already represented. Slugs are unique in the Shop model, so keep
  // the first document per slug.
  const shopSources = [...shopsRaw, ...products.map((product) => product.shop)];
  const shops = dedupeBy(shopSources.filter(Boolean), (shop) => shop.slug).map(
    (shop) => {
      const ownerSub = subFor(shop.user) || `seed:shop:${shop.slug}`;
      return {
        ownerSub,
        name: shop.name,
        slug: shop.slug,
        phone: shop.phone || "",
        category: shop.category || "",
        description: shop.description || "",
        address: shop.address || "",
        coverPicture: shop.coverPicture || "",
        profilePicture: shop.profilePicture || "",
        status: "active",
        members: [{ sub: ownerSub, role: "owner" }],
        email: shop.email || "",
        verified: Boolean(shop.verified),
        socialLinks: shop.socialLinks || {},
        products: [],
        legacyId: shop.id || null,
        createdAt: now,
        updatedAt: now,
      };
    },
  );

  // Orders: keep the template payload under `legacy` and add the fields the
  // Order model requires (unique paymentIntentId, currency, amount) so seeding
  // does not violate the model's unique index.
  const ORDER_STATUS = {
    Delivered: "paid",
    Processing: "pending",
    Pending: "pending",
    Cancelled: "canceled",
  };
  const orders = ordersRaw.orders.map((order) => {
    const user = order.users;
    return {
      paymentIntentId: `seed_${order.id}`,
      status: ORDER_STATUS[order.status] || "pending",
      currency: "usd",
      amount: order.totalPrice ?? 0,
      items: (order.items || []).map((item) => ({
        productId: item.product_name,
        title: item.product_name,
        price: item.product_price,
        qty: item.product_quantity,
      })),
      customer: {
        sub: subFor(user) || null,
        email: user?.email || null,
        name: fullName(user?.name),
      },
      paidAt: order.isDelivered ? toDate(order.deliveredAt) || now : null,
      legacy: order,
      createdAt: toDate(order.createdAt) || now,
      updatedAt: now,
    };
  });

  const withSource = (items, source) =>
    items.map((item) => ({ ...item, source }));

  // Categories appear across several demos with distinct ids; keep them all and
  // tag the origin so callers can filter by demo/catalog. The dedupe key must
  // include the source: fashion-3 and dashboard share ids but differ in content.
  const categories = dedupeBy(
    [
      ...withSource(fashion3Categories.categories, "fashion-3"),
      ...withSource(dashboardCategories.categories, "dashboard"),
      ...withSource(sales.categories, "sales-1"),
      ...withSource(sales.categoriesTwo, "sales-2"),
    ],
    (category) => `${category.source}:${category.id || category.slug}`,
  );

  const brands = dedupeBy(
    [
      ...withSource(fashion3.brands, "fashion-3"),
      ...withSource(dashboardBrands.brands, "dashboard"),
    ],
    (brand) => brand.id || brand.slug,
  );

  const refundRequests = dedupeBy(
    [...dashboardRefundRequests.refundRequest, ...vendor.refundRequest],
    (request) => JSON.stringify(request),
  );

  const storeConfig = {
    _id: "store",
    key: "store",
    footer: {
      appStoreUrl: "#",
      playStoreUrl: "#",
      logo: "/peaks-logo-black.png",
      contact: layoutData.footerContact,
      about: layoutData.footerAboutLinks,
      socials: layoutData.footerSocialLinks,
      description: layoutData.footerDescription,
      customers: layoutData.footerCustomerCareLinks,
    },
    mobileNavigation: {
      version1: layoutData.mobileNavigation,
      version2: layoutData.mobileNavigationTwo,
      logo: "/peaks-logo-black.png",
    },
    topbar: {
      label: "HOT",
      title: "Free Express Shipping",
      socials: layoutData.topbarSocialLinks,
      languageOptions: layoutData.languageOptions,
    },
    header: {
      categories: layoutData.categories,
      categoryMenus: navigations.categoryMenus,
      navigation: navbarNavigation,
      logo: "/peaks-logo-black.png",
    },
    createdAt: now,
    updatedAt: now,
  };

  return [
    { name: "products", docs: products },
    { name: "relatedproducts", docs: relatedProducts },
    { name: "frequentlybought", docs: frequentlyBought },
    { name: "shops", docs: shops },
    { name: "users", docs: users },
    { name: "addresses", docs: addressRaw.addressList },
    { name: "orders", docs: orders },
    { name: "adminorders", docs: dashboardOrders.orders },
    { name: "carts", docs: cartRaw.default },
    { name: "tickets", docs: ticketRaw.ticketList },
    { name: "messages", docs: ticketRaw.messageList },
    { name: "reviews", docs: productsData.reviews },
    { name: "adminreviews", docs: dashboardReviews.reviews },
    { name: "productreviews", docs: vendor.productReviews },
    { name: "categories", docs: categories },
    { name: "brands", docs: brands },
    { name: "blogs", docs: fashion3.blogs },
    { name: "services", docs: fashion3.serviceList },
    { name: "carousels", docs: fashion3.mainCarouselData },
    {
      name: "navigations",
      docs: [
        { type: "navbar", items: navbarNavigation },
        { type: "categoryMenus", items: navigations.categoryMenus },
        { type: "categoriesMegaMenu", items: categoriesMegaMenu.default },
      ],
    },
    { name: "productvariants", docs: productVariants.default },
    { name: "sellers", docs: dashboardSellers.sellers },
    { name: "customers", docs: dashboardCustomers.customers },
    { name: "payouts", docs: dashboardPayouts.payouts },
    { name: "payoutrequests", docs: dashboardPayoutRequests.payoutRequests },
    { name: "vendorpayoutrequests", docs: vendor.payoutRequests },
    { name: "earninghistory", docs: dashboardEarningHistory.earningHistory },
    { name: "packagepayments", docs: dashboardPackagePayments.packagePayments },
    { name: "refundrequests", docs: refundRequests },
    {
      name: "platformsummary",
      docs: [dashboardPlatformSummary.platformSummary],
    },
    { name: "dashboardcards", docs: dashboardData.cardList },
    { name: "recentpurchases", docs: dashboardData.recentPurchase },
    { name: "stockoutproducts", docs: dashboardData.stockOutProducts },
    { name: "adminproducts", docs: dashboardProducts.products },
    { name: "layouts", docs: [storeConfig] },
  ];
}

// --- backup / reset ---------------------------------------------------------

// Keep backup filenames filesystem-safe: a collection name is database-controlled
// and could otherwise contain path separators or `..`.
function safeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

async function backupDatabase(db, stamp) {
  const dir = path.join(process.cwd(), ".seed-backups", stamp);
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
    `[seed] Backed up ${names.length} collection(s) to ${path.relative(process.cwd(), dir)}`,
  );
  return dir;
}

async function restoreBackup(db, dir) {
  const files = fs.readdirSync(dir).filter((file) => file.endsWith(".json"));
  for (const file of files) {
    const name = file.slice(0, -".json".length);
    const docs = BSON.EJSON.parse(
      fs.readFileSync(path.join(dir, file), "utf8"),
    );
    await db.collection(name).deleteMany({});
    if (docs.length)
      await db.collection(name).insertMany(docs, { ordered: false });
  }
  console.warn(`[seed] Restored ${files.length} collection(s) from backup`);
}

async function emptyDatabase(db, names) {
  for (const name of names) {
    await db.collection(name).deleteMany({});
  }
  console.log(`[seed] Emptied ${names.length} collection(s)`);
}

// --- main -------------------------------------------------------------------

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    !args.options.uri &&
    !process.env.MONGODB_URI
  ) {
    throw new Error("MONGODB_URI is required in production");
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    parsed = null;
  }

  console.log(
    `[seed] Target: ${parsed ? `${parsed.host}${parsed.pathname}` : uri}`,
  );
  console.log(
    `[seed] Mode: ${dryRun ? "dry-run" : "apply"}${keep ? ", keep existing" : ", empty first"}`,
  );

  const datasets = (await buildDatasets()).filter(
    (dataset) => !only || only.has(dataset.name),
  );

  const total = datasets.reduce((sum, dataset) => sum + dataset.docs.length, 0);
  console.log(
    `[seed] Prepared ${datasets.length} collection(s), ${total} document(s):`,
  );
  for (const dataset of datasets) {
    console.log(`  - ${dataset.name}: ${dataset.docs.length}`);
  }

  if (dryRun) {
    console.log("[seed] Dry run complete. No changes written.");
    return;
  }

  const host = parsed?.hostname || "";
  const isLocal = !parsed || LOCAL_HOSTS.has(host);
  if (!confirmed) {
    throw new Error(
      "Refusing to empty the database without --yes. Use --dry-run to preview.",
    );
  }
  if (!isLocal && !allowRemote) {
    throw new Error(
      `Refusing to wipe non-local host "${host}" without --allow-remote.`,
    );
  }

  await connect();
  const db = mongoose.connection.db;

  let backupDir = null;
  if (!keep) {
    if (!noBackup)
      backupDir = await backupDatabase(
        db,
        new Date().toISOString().replace(/[:.]/g, "-"),
      );
    // Only clear the collections being seeded so --only cannot wipe the whole
    // database; without --only this is every collection (a full reset).
    const namesToEmpty = only
      ? datasets.map((dataset) => dataset.name)
      : (await db.listCollections().toArray()).map((c) => c.name);
    await emptyDatabase(db, namesToEmpty);
  }

  try {
    for (const dataset of datasets) {
      if (!dataset.docs.length) {
        await db.createCollection(dataset.name).catch(() => {});
        continue;
      }
      // Drop mock credentials embedded in the seed data before persisting.
      const docs = stripPasswords(dataset.docs);
      const result = await db
        .collection(dataset.name)
        .insertMany(docs, { ordered: false });
      console.log(`[seed] ${dataset.name}: inserted ${result.insertedCount}`);
    }
  } catch (error) {
    if (backupDir) {
      console.error("[seed] Seeding failed; restoring from backup...");
      await restoreBackup(db, backupDir).catch((restoreError) =>
        console.error(`[seed] Restore failed: ${restoreError.message}`),
      );
    }
    throw error;
  }

  console.log(`[seed] Done. ${datasets.length} collection(s) seeded.`);
}

main()
  .catch(async (error) => {
    console.error(`[seed] Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
