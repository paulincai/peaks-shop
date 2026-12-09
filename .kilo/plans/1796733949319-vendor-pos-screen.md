# Vendor POS Screen (`/vendor/[shopSlug]/pos`)

## Goal

Give a vendor a fast, mobile-friendly Point of Sale inside the existing vendor
dashboard so they can ring up sales at local markets and **discharge the same
product inventory** they sell online. Cash, manual card entry via Stripe Payment
Element, and "other" tender are supported in the phone browser. Recording a sale
also creates a `Sale` document and an auditable sales history for the shop.

## Decisions (locked)

- **Persistence:** new dedicated `Sale` model scoped by `shopSlug`. `Order` stays
  online-Stripe-only and is not touched.
- **Route:** `GET /vendor/pos` resolves the vendor's shop and **redirects** to
  `/vendor/<shopSlug>/pos`. The POS page lives under the existing vendor layout
  guard (`src/app/vendor/[shopSlug]/layout.jsx`), so authorization is unchanged.
- **Inventory:** **strict** discharge. On finalize, atomically decrement each
  line with the exact `$elemMatch`/`$inc` pattern used by the Stripe webhook
  (`src/app/api/webhooks/stripe/route.js:56-90`). If any line would go negative,
  abort the whole sale with `409` and no stock is changed.
- **Card flow:** manual capture. Server creates the PaymentIntent; client
  confirms with Payment Element; client calls a finalize endpoint that
  re-verifies the intent server-side, claims the sale (idempotent), decrements
  stock, creates the `Sale`, then **captures** the payment. If stock fails, the
  uncaptured intent is canceled (no charge).
- **Catalogue:** all of the shop's products (published and draft), search by
  name, size-aware line selection (only in-stock sizes selectable).
- **Post-sale:** on-screen confirmation with sale number + total, a "Charge
  another" reset, and an **optional email receipt** (card sales can use Stripe's
  receipt email; cash/other capture an optional email on the Sale).
- **History:** read-only `Sales` list page under `/vendor/[shopSlug]/sales`.
- **Cart state:** POS-local React state (does not reuse the customer cart
  context/hook).

## Important constraints & risks

- **Tap to Pay is not possible in a browser.** Stripe supports Tap to Pay only
  via the native iOS/Android/React Native Terminal SDKs. The Terminal JS/browser
  SDK only works with network/internet readers (WisePOS E, S700/S710, Verifone)
  or a sandbox simulated reader. This plan therefore ships browser Payment
  Element card entry. Leave a clean seam (a `chargeMethod` field + a dedicated
  finalize hook) so a future native app or a network-reader integration can be
  added without reshaping the sale model.
- Money is in **AED, minor units (fils)** like checkout: `toMinorUnits` in
  `src/lib/stripe/cart.js`. Reuse `getStripeCurrency()` and
  `MINIMUM_PAYMENT_AMOUNT`.
- Product stock is per-size in `sizes[].stock` and mirrored in scalar `stock`
  (`src/lib/products/fields.js`; `normalizeProductPatchInput` derives `stock`
  from `sizes`). Size-less products fall back to scalar `stock`.
- The existing Stripe webhook only reconciles `Order`, so POS sales must **not**
  depend on it. The finalize endpoint is the single source of truth for POS.
- `Sale` is shop-scoped but has **no ownerSub/Shop ref required**; keep
  `shopSlug` as the scope key to match `Product`/`Shop` conventions.

---

## Implementation tasks (ordered)

### 1. Model: `Sale`

Create `src/models/Sale.model.js`:

- `shopSlug` (required, indexed), `staffSub` (the ringing vendor's `sub`),
  `staffName` (snapshot string).
- `status`: `"pending" | "paid" | "canceled"` (default `paid` once finalized;
  `pending` only for an in-flight card sale so a crash is auditable).
- `channel`: `"pos"`.
- `chargeMethod`: `"cash" | "card" | "other"`.
- `currency`, `amount` (minor units), `subtotal` (minor units).
- `items[]`: `{ productId, title, sku?, color, size, unitPrice (major units as
stored today), qty }` — mirror the `Order.items` shape for consistency.
- `customerEmail` (optional).
- `stripePaymentIntentId` (optional, unique sparse index) — for card sales.
- `stockDecremented` boolean (guard, mirrors `Order`).
- `createdBySub`, `finalizedAt`, `timestamps`.
- Indexes: `{ shopSlug, createdAt: -1 }` for the history list; unique sparse on
  `stripePaymentIntentId`.

Add a note: `strict: true` (default) so all fields are declared — this matches
the lesson in `Order.model.js` about `$set` dropping undeclared flags.

### 2. Shared POS logic: `src/lib/sales/`

Create a dependency-free field/normalize module and a server module:

- `src/lib/sales/fields.js`
  - `normalizeSaleLines(body.items)`: validate productId (ObjectId),
    qty (1..999), size/color strings, `chargeMethod`, optional `customerEmail`
    (basic regex + length cap). Returns `{ lines } | { error }` with stable
    codes (`invalid_items`, `invalid_qty`, `invalid_method`, `invalid_email`).
  - `MAX_POS_ITEMS` cap (e.g. 100) and `mergePosLines` by
    `productId::color::size` (same collapse rule as
    `mergeCartLines` in `api/checkout/payment-intent/route.js`).
  - `toClientSale(sale)` projection for the history page.

- `src/lib/sales/index.js` (server-only)
  - `resolveSaleLines(lines, productsById)`: re-resolve unit price server-side
    (sale-aware, identical to `resolveItems` in the payment-intent route),
    enforce color match, set `price` from DB (ignore client price), and return
    per-line failures (`not_found`, `size_required`, `size_unavailable`,
    `insufficient_stock` with `available`).
  - `finalizeSale({ shopSlug, staffSub, staffName, chargeMethod, lines,
customerEmail, stripePaymentIntentId })`:
    1. Build the same atomic `$inc` `bulkWrite` ops as the webhook
       (size lines use `$elemMatch {size, stock >= qty}`; size-less use scalar).
    2. Run `Product.bulkWrite(ops, { ordered: false })`.
    3. If `modifiedCount !== ops.length`, **roll back** applied decrements
       (inverse `$inc`) and return `{ error: "insufficient_stock", items }`
       — no `Sale` is created.
    4. Insert the `Sale` with `stockDecremented: true`, status `paid`,
       `amount`/`subtotal` from minor units.
    5. Return `{ sale }`.
  - Make `finalizeSale` idempotent when `stripePaymentIntentId` is set: an
    existing `Sale` for that intent is returned instead of double-decrementing.
  - `listShopSales(shopSlug)`: newest-first, projected, bounded (e.g. 200) for
    the history page (mirror `listShopProducts`).

> Prefer extracting the decrement-ops builder into a small shared helper
> (`src/lib/products/stock.js`) used by **both** `finalizeSale` and the Stripe
> webhook, so the two discharge paths can never drift. Update the webhook to
> import it (behavior unchanged).

### 3. API routes

All under `src/app/api/pos/` and authorized with the existing
`authorizeShopManager` (`src/lib/products/authorize.js`) against `shopSlug`.

- `POST /api/pos/sale` — **cash / other** (and card-without-stripe fallback if
  desired). Body `{ shopSlug, chargeMethod, items, customerEmail? }`.
  - `normalizeSaleLines` → `resolveSaleLines` → if failures return `409
{ error: "insufficient_stock", items }` or `400 { error }`.
  - `finalizeSale(...)` → `201 { sale: toClientSale(sale) }`.
- `POST /api/pos/card/intent` — create a **manual-capture** PaymentIntent.
  - Validate + resolve lines exactly like the sale route (so stock is known to
    be available at intent time as a UX pre-check).
  - Create `stripe.paymentIntents.create({ amount, currency,
capture_method: "manual", receipt_email: customerEmail || undefined,
metadata: { shopSlug, staffSub, channel: "pos" }, automatic_payment_methods:
{ enabled: true } })`.
  - Return `{ clientSecret, paymentIntentId }`. Do not persist a `Sale` yet
    (optionally write a `pending` Sale for audit; if so, key it by intent id).
- `POST /api/pos/card/finalize` — body `{ shopSlug, paymentIntentId, items,
customerEmail? }`.
  - Retrieve the intent; require `status === "requires_capture"` (already
    confirmed/authorized). If `succeeded`/`canceled`, handle idempotently.
  - Idempotency: if a `Sale` already exists for the intent, return it.
  - `finalizeSale(...)` with `stripePaymentIntentId`.
  - On success `stripe.paymentIntents.capture(paymentIntentId)`; if capture
    fails, mark the Sale `canceled`, roll back stock, surface an error.
  - On `insufficient_stock`: `stripe.paymentIntents.cancel(...)` and return
    `409` (no charge captured).
  - Re-verify amount matches the intent amount; reject mismatches (`400`).

### 4. Page + navigation

- `src/app/vendor/pos/page.jsx`: server component that mirrors
  `src/app/vendor/page.jsx` — `getCurrentUser()`, `getVendorMembership(user.sub)`,
  redirect to `loginPath("/vendor/pos")`, `/shops/create` when no shop, else
  `redirect(`/vendor/${membership.shop.slug}/pos`)`.
- `src/app/vendor/[shopSlug]/pos/page.jsx`: server component. Re-resolve shop
  with `getShopBySlug`, load products with `listShopProducts`, map to
  `toClientProduct`, and render `PosPageView`. `export const metadata` +
  `dynamic = "force-dynamic"`.
- `src/app/vendor/[shopSlug]/sales/page.jsx`: server component rendering
  `VendorSalesPageView` from `listShopSales(shopSlug)`.
- `src/components/layouts/vendor-dashboard/dashboard-navigation.js`: add a
  "Point of Sale" item (icon: `duotone.DataTable` or reuse `duotone.Order`) at
  the top of the shop-owner group with `path: \`${base}/pos\``, and a "Sales"
  entry with path `${base}/sales` (e.g. under Products or its own item).

### 5. POS UI (`src/pages-sections/vendor-dashboard/pos/page-view/`)

Follow existing patterns (`page-wrapper.jsx`, MUI, `components/form-hook`, the
`VendorProductForm` style). Keep it responsive (phone-first):

- `pos.jsx` (client): top level. Holds POS-local cart state
  `[{ productId, title, color, size, unitPrice, qty }]`, a search field, and the
  charge panel.
- `product-grid.jsx`: searchable grid/list of in-stock products; clicking one
  adds it (size-less) or opens a size picker; disabled/empty sizes are not
  selectable. Show thumbnail, name, price, per-size stock.
- `size-picker.jsx`: MUI dialog listing sizes with stock > 0.
- `cart-panel.jsx`: line items with qty +/- and remove, subtotal, charge-method
  selector (`Cash` / `Card` / `Other`), optional customer email, and the primary
  "Charge {total}" button. Uses `currency()` from `src/lib` for display and
  `toMinorUnits`/`MINIMUM_PAYMENT_AMOUNT` for the amount.
- `card-payment.jsx`: wraps Payment Element in `Elements` (deferred intent
  pattern like `src/pages-sections/payment/payment-form.jsx`):
  `elements.submit()` → `POST /api/pos/card/intent` → `stripe.confirmPayment({
clientSecret, redirect: "if_required" })` → `POST /api/pos/card/finalize`.
  Surface `409` inventory errors inline and offer to fix the cart.
- Cash/Other: call `POST /api/pos/sale` directly.
- `sale-confirmation.jsx`: on-screen confirmation (sale number, total, method,
  items), "Charge another" resets the cart, optional "email receipt" affordance
  (card: uses Stripe's `receipt_email`; cash/other: pass `customerEmail` to the
  sale route). No printing.
- `page-view/index.js`: export `PosPageView`.
- `src/pages-sections/vendor-dashboard/sales/page-view/`: `vendor-sales.jsx`
  (client, read-only table: date, sale #/id short, items count, method, total)
  plus `index.js` exporting `VendorSalesPageView`. Reuse
  `components/data-table` + `hooks/useMuiTable` like `vendor-products.jsx`.

### 6. Environment

No new env vars are required for the web path (reuse `STRIPE_SECRET_KEY`,
`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_STRIPE_CURRENCY`). If a future
network-reader integration is added, it will need a Terminal connection-token
endpoint; **out of scope here** but note it in `.env.example` comments.

### 7. Docs/JSDoc

Add short header comments matching the codebase style explaining: strict
discharge, manual-capture finalize, idempotency, and the browser Tap-to-Pay
limitation. Keep them concise.

---

## Validation plan

- **Auth:** `/vendor/pos` redirects correctly (no shop → `/shops/create`; no
  login → login; staff → 404 via layout guard); POS shows only the URL shop's
  products.
- **Cash sale:** add items, charge cash → stock for the exact `size` decreases by
  qty and scalar `stock` matches; a `Sale` row is created; confirmation shows.
- **Strict stock:** attempt to sell more than available (or two tills racing) →
  `409`, no stock change, no `Sale`.
- **Card sale (Stripe test mode):** intent created with
  `capture_method: manual`; confirm with `4242 4242 4242 4242`; finalize →
  stock decremented, `Sale` created, intent `succeeded` (captured). Verify
  `receipt_email` set when an email is entered.
- **Card stock failure:** force `insufficient_stock` at finalize → intent
  canceled, no charge, stock unchanged, UI shows the conflict.
- **Idempotency:** re-POST card finalize for the same intent → returns the same
  `Sale`, no double decrement.
- **Size-less product:** uses scalar `stock` path; decrement and guard work.
- **Sales history:** new sale appears newest-first on `/vendor/[shopSlug]/sales`,
  scoped to the shop.
- **Lint/build:** `pnpm lint` and `pnpm build` clean. `src/lib/sales/fields.js`
  must stay dependency-free if imported by client components.

## Out of scope (explicit)

- Real Tap to Pay (requires a native iOS/Android/React Native app — no browser
  path exists).
- Network-reader integration (WisePOS E/S700/Verifone) and its connection-token
  endpoint.
- Receipt printing, barcode scanner, refunds from POS, offline mode, multi-till
  locking, tax handling beyond what products already carry.
