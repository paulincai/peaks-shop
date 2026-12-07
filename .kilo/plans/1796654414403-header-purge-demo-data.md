# Plan: Homepage topbar, role-scoped menu, and demo-data purge

## Goal
1. Remove the dark top bar from the homepage only.
2. Remove platform-admin/vendor functions from the top navigation; expose role-appropriate vendor/admin functions from the user avatar menu, with no new avatar-image plumbing.
3. Purge the live MongoDB of all products and shops except the `peaks-sports` shop, plus the demo transactional collections, and adjust the seed pipeline so a future reseed does not recreate demo data.

## Decisions (confirmed with user)
- Keep the shop with slug `peaks-sports` (fallback match by name only if slug is absent — abort if not found).
- Delete all other shops and all products not linked to `peaks-sports`; also clear the demo transactional/support/catalog-support collections. Leave `users`, `layouts`, `navigations`, `categories`, `brands`, `blogs`, `services`, `carousels` intact.
- Also clean the seed pipeline so `pnpm db:seed:apply` does not reinsert demo shops/products/orders/etc.
- Remove the dark top bar on the homepage only, via a prop on `ShopLayout3`.
- Keep the current initials/generic avatar as the menu trigger; it is only the entry point for vendor/admin functions.
- Scope is DB + seed pipeline only. The storefront still renders from the static axios mock layer; wiring the catalog to MongoDB is explicitly out of scope (see Risks).

## Key context discovered
- Homepage `/` is `src/app/(fashion-3)/page.jsx`, rendered by `src/components/layouts/shop-layout-3/shop-layout-3.jsx`, which renders the dark `<Topbar>` (styled with `theme.palette.grey[900]` in `src/components/topbar/styles.js`). The same layout is shared by `/products`, `/shops`, `/checkout`, `/(customer-dashboard)`, `/order-confirmation`, `/(checkout)`, `/fashion-3`.
- The top menu is static data: `src/data/navbarNavigation.js`. It is used by:
  - the runtime mock `/api/layout` (`src/__server__/__db__/layout/index.js`),
  - the desktop `NavigationList` and the mobile `MobileMenu`,
  - the seed (`scripts/seed.mjs` seeds it into `layouts`/`navigations`).
  It is not filtered by role.
- The user menu is `src/components/header/header-account.jsx`. It already calls `/api/auth/me`, which returns `{ sub, email, name, role, userType, shop }` (`src/lib/auth/server.js`). `userType` is one of `platform_admin | vendor_admin | customer` (`src/lib/auth/roles.js`); `shop` is `{ id, slug, name, role }` or null.
- DB collections are created by `scripts/seed.mjs` into lowercase/plural names; Mongoose models (`Product`, `Shop`, `Order`, `User`, ...) are in `src/models`. `Product` is schema-less (`strict:false`, collection `products`); products carry a `shop: { slug, ... }` object. `Payment.model.js` is empty (no `payments` collection); the closest collections are `packagepayments`, `payouts`, `payoutrequests`, `vendorpayoutrequests`, `earninghistory`.
- No `peaks-sports` shop/product exists in the static seed data or `.seed-backups`; it exists only in the live DB.

## Tasks

### A. Homepage-only top bar removal
1. `src/components/layouts/shop-layout-3/shop-layout-3.jsx`
   - Add `showTopbar = true` to the props destructure.
   - Wrap the `<Topbar>…</Topbar>` block in `{showTopbar ? (…) : null}`.
2. `src/app/(fashion-3)/layout.jsx`
   - Pass `showTopbar={false}` to `<ShopLayout3 data={data} showTopbar={false}>`.
   - Do not change the other layouts that share `ShopLayout3`.

### B. Remove admin/vendor functions from the top menu
1. `src/data/navbarNavigation.js`
   - Delete the entire final `Admin` entry (the item whose `title` is `"Admin"` with children Platform Admin / Shop Owner / Products / Orders / Customers / Sellers / Payouts).
2. Confirm no other file references the removed labels in a top-nav context. The mobile menu and the mock/seed layout all read this same array, so no separate edit is required.

### C. Role-scoped user avatar menu
1. `src/components/header/header-account.jsx`
   - Keep the existing signed-out state (generic `AccountCircleOutlined` linking to `/login`).
   - Keep the existing `/api/auth/me` fetch and initials `Avatar` trigger.
   - Render signed-in menu items conditionally (import `USER_TYPES` from `lib/auth/roles`):
     - Always: `Profile` → `/profile`; `My Orders` → `/orders`.
     - Vendor: when `user.userType === USER_TYPES.VENDOR_ADMIN && user.shop?.slug` → `Manage <user.shop.name>` → `/vendor/<slug>/dashboard` (all vendor functions live behind this dashboard's sidebar).
     - Any signed-in user: `Create Shop` → `/shops/create`.
     - Platform admin: when `user.userType === USER_TYPES.PLATFORM_ADMIN` → `Platform Admin` → `/admin/dashboard`.
     - Always: `Sign out` → `LOGOUT_PATH`.
   - Because the mobile header also renders `HeaderAccount`, this covers desktop and mobile.
   - Do not add avatar-image storage or expose a new field on `User`; the generic/initials avatar stays.

### D. Live-DB purge script
1. Add `scripts/purge-demo-data.mjs`, mirroring `scripts/seed.mjs` conventions:
   - Load secrets via `scripts/load-secrets.cjs`; resolve URI from `--uri`, `MONGODB_URI`, then `mongodb://127.0.0.1:27017/bazaar`.
   - Flags: `--dry-run`, `--yes` (required to mutate), `--allow-remote` (required for non-local host), `--no-backup`, `--uri=`, `--keep-slug=peaks-sports`.
   - Reuse the SRV retry + `LOCAL_HOSTS` guards from `seed.mjs`.
2. Behavior:
   - Resolve the keep shop: `db.collection("shops").findOne({ slug: keepSlug })`. Abort with a clear error if not found.
   - Unless `--no-backup`, back up every collection to `.seed-backups/<ISO-timestamp>-purge/` using `BSON.EJSON.stringify(docs, { relaxed: false })`.
   - Delete:
     - `shops.deleteMany({ slug: { $ne: keepSlug } })`.
     - `products.deleteMany({ "shop.slug": { $ne: keepSlug } })` (also removes products with no shop; keeps `peaks-sports` products).
     - Clear (deleteMany `{}`): `relatedproducts`, `frequentlybought`, `productvariants`, `orders`, `adminorders`, `carts`, `addresses`, `tickets`, `messages`, `reviews`, `adminreviews`, `productreviews`, `payouts`, `payoutrequests`, `vendorpayoutrequests`, `earninghistory`, `packagepayments`, `refundrequests`, `platformsummary`, `sellers`, `customers`, `dashboardcards`, `recentpurchases`, `stockoutproducts`, `adminproducts`.
   - Leave untouched: `users`, `layouts`, `navigations`, `categories`, `brands`, `blogs`, `services`, `carousels`.
   - Print a per-collection matched/deleted report; in `--dry-run` print counts via `countDocuments` and write nothing.
3. `package.json`: add `"db:purge": "node --no-warnings scripts/purge-demo-data.mjs"`.

### E. Seed pipeline cleanup
1. `scripts/seed.mjs`
   - Add `const KEEP_SHOP_SLUG = process.env.KEEP_SHOP_SLUG || "peaks-sports";`.
   - Filter `shops` to `slug === KEEP_SHOP_SLUG` and `products` to `shop?.slug === KEEP_SHOP_SLUG` (expected empty; the static data has no `peaks-sports`).
   - Exclude the demo transactional/catalog-support datasets from the returned list (same set as D: `relatedproducts`, `frequentlybought`, `productvariants`, `orders`, `adminorders`, `carts`, `addresses`, `tickets`, `messages`, `reviews`, `adminreviews`, `productreviews`, `payouts`, `payoutrequests`, `vendorpayoutrequests`, `earninghistory`, `packagepayments`, `refundrequests`, `platformsummary`, `sellers`, `customers`, `dashboardcards`, `recentpurchases`, `stockoutproducts`, `adminproducts`). A single `DEMO_DATASETS` `Set` + filter is enough; do not restructure the builders.
   - Exclude demo `users` from seeding as well (the `users` dataset is entirely demo and derived from the removed shops/products/orders). The platform admin is provisioned at login via `provisionUser` (`src/lib/auth/users.js`).
   - Keep seeding: `layouts`, `navigations`, `categories`, `brands`, `blogs`, `services`, `carousels`.
   - Keep `--only`, backup/restore, and empty-first behavior; update the dry-run report so excluded collections show `0`.

## Validation
- `pnpm lint`.
- `node scripts/purge-demo-data.mjs --dry-run`: verify it resolves `peaks-sports`, reports the shops/products counts to delete, and lists the demo collections to clear.
- Run purge (`node scripts/purge-demo-data.mjs --yes`, add `--allow-remote` for the Atlas URI; keep the backup): then read-check that `shops` has exactly 1 doc (`peaks-sports`), `products` contains only `peaks-sports` products, and each demo collection is empty.
- `pnpm db:seed` (dry-run): confirm demo datasets report `0` and only config collections are seeded; `pnpm db:seed:apply` can be spot-checked on a scratch DB.
- UI (run `pnpm dev`):
  - Homepage `/` has no dark top bar; `/products` and `/shops` still show it.
  - Top navigation (desktop and mobile) has no Admin dropdown.
  - Avatar menu: signed-out → `/login`; customer → Profile / My Orders / Create Shop / Sign out; vendor → adds `Manage <shop>`; platform admin → adds `Platform Admin`. No platform-admin items visible to customer/vendor.
  - `/admin/dashboard` and `/vendor/<slug>/dashboard` remain reachable via the avatar menu and still guarded by `src/proxy.js` and the area layouts.

## Risks / notes
- Destructive on a remote Atlas DB. Always back up first; `--yes` and `--allow-remote` are mandatory guards.
- The product→shop link depends on each product's `shop.slug`. If `peaks-sports` products use a different field (e.g., an `ownerSub`/`shopId`), the delete filter would remove them. Confirm the real link by inspecting a `peaks-sports` product before running the mutation.
- The storefront still renders demo shops/products from the static axios mock (`src/__server__`, `src/data`); the DB purge does not change the shopper-visible catalog. Wiring the catalog to MongoDB is a separate follow-up.
- Excluding demo `users` from the seed means a freshly reseeded DB has no users until someone logs in; the first login re-provisions the platform admin from `TOURIEL_PLATFORM_ADMIN_EMAILS`.

## Open questions
- Confirm the field that links a `peaks-sports` product to its shop (expected `shop.slug`).
- Decide later whether demo `blogs`/`services`/`carousels` should also be dropped from the seed (kept by default in this plan).
