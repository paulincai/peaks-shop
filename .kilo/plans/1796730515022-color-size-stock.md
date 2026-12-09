# Color & Size Product Page + Per-Size Inventory

## Goal

1. Replace the hard-coded "Option" / "Type" selector on the product page with a real **Color** (read-only attribute) and **Size** selector sourced from product data.
2. Disable a size chip when that size has no stock; if **every** size is unavailable, mark the product "Not available".
3. Let vendors set **stock quantity per size** in the vendor product form, and **discharge the correct size** as items sell.

## Decisions (resolved with user)

- **Model:** one color per product (existing `product.color`), stock tracked **per size**.
- **Decrement timing:** on **confirmed payment** (Stripe webhook `payment_intent.succeeded`), not at cart or intent creation.
- **Cart line identity:** `productId + color + size` (S and M of same product are separate lines). Cart items carry both `color` and `size`.
- **Checkout strictness:** at PaymentIntent creation, re-fetch products from Mongo, verify stock and **recompute the amount from DB prices** (ignore client prices); reject with `409` if a size is short. Webhook decrements atomically, never below 0.
- **Add-to-cart entry points without a size** (product-card hover "+" and Quick View): navigate to `/products/[slug]` to pick a size instead of adding directly. Product page Add to Cart is disabled until an available size is selected.

## Current state (evidence)

- `src/pages-sections/product-details/product-intro/product-variant-selector.jsx` renders static `src/data/product-variants.js` ("Option"/"Type"); receives no props, never filters by product, never reaches the cart.
- `src/pages-sections/product-details/product-intro/product-intro.jsx:60` mounts it with no props; `:72` hard-codes `<p>Stock Available</p>`.
- `src/pages-sections/product-details/product-intro/add-to-cart.jsx` dispatches `CHANGE_CART_AMOUNT` with `{id,slug,price,title,thumbnail,qty}` — no size/color.
- `src/contexts/CartContext.jsx:50` dedupes cart lines by `item.id` only; `INITIAL_CART` seeds 3 demo lines.
- Products are schemaless Mongoose docs (`src/models/Product.model.js`, collection `products`). Field normalization/validation lives in `src/lib/products/fields.js` (`normalizeProductInput`, `normalizeProductPatchInput`, `toClientProduct`, `toStorefrontProduct`; `PRODUCT_FIELD_LIMITS`).
- Seeds already write `sizes: ["S","M","L","XL","XXL"]`, `color`, `colors:[color]`, `stock:0` (`scripts/seed-goat-collection.mjs:190-207`) but nothing reads them.
- Vendor form `src/pages-sections/vendor-dashboard/products/vendor-product-form.jsx` has a single `stock` text field (`:239-249`), a `stock` yup rule (`:34`), prefill `:71`, payload `:128`.
- Vendor list shows raw `product.stock` (`vendor-product-row.jsx:108`).
- API: `src/app/api/products/route.js` (GET/POST), `src/app/api/products/[id]/route.js` (GET/PUT/DELETE) → `src/lib/products/index.js` + `fields.js`.
- Checkout: `src/app/api/checkout/payment-intent/route.js` builds amount from client `items` via `src/lib/stripe/cart.js` (`normalizeCartItems`, `calculateCartAmount`) and persists an `Order` (`src/models/Order.model.js`, item schema = `productId,title,price,qty`).
- Webhook: `src/app/api/webhooks/stripe/route.js` already handles `payment_intent.succeeded|payment_failed|canceled`; status update only, no stock logic.
- Product page server data: `src/app/products/[slug]/page.jsx` → `getStorefrontProductPage` (`src/lib/products/index.js`); embedded copy at `src/app/embed/products/[slug]/page.jsx`; quick view at `src/app/@modal/(.)products/[slug]/view/quick-view.jsx`.
- Storefront cards: `src/components/product-grid.jsx` → `src/components/product-cards/product-card-8/product-card.jsx` + `hover-actions.jsx`.

## Data model changes

Persist on each product document:

- `color` (string) — the product's single color name (already present in seeds; new form field for others).
- `sizes` (array of `{ size: string, stock: number }`) — replaces the bare `sizes: ["S","M",...]` string array; `stock` is an integer ≥ 0.
- Keep the scalar `stock` as a **derived total** = `Σ sizes[].stock`, maintained on every write, so existing list/legacy reads still work. Do not let the two diverge.

Order line item (extend `Order.model.js` item schema): add `color: String`, `size: String`. Keep `productId,title,price,qty`.

## Implementation tasks (ordered)

### 1. Product field layer (`src/lib/products/fields.js`)

- Add limits: `color` (length ≤ 40), `sizes` (`maxItems` ≤ 20, size label length ≤ 16, per-size stock ≤ `PRODUCT_FIELD_LIMITS.stock`).
- Add `normalizeSizes(value)` → dedupes labels, trims, coerces stock to non-negative int, drops blank labels; returns `{ sizes }` or `{ error: "sizes_invalid" }`.
- Extend `normalizeProductPatchInput`:
  - Accept `color` (cleanString, optional).
  - Accept `sizes`; when present, validate via `normalizeSizes` and **derive `fields.stock = Σ stock`**.
  - If `body.stock` is sent alongside `sizes`, ignore the raw stock and use the derived total (log/document this).
- Extend `normalizeProductInput`: `sizes` optional (default `[]`), `color` optional (`""`). Keep `stock` required only when `sizes` absent; if `sizes` present, derive `stock`.
- Extend `toClientProduct`: emit `color: String(product.color||"")` and `sizes: [{size, stock}]` (normalize legacy string-array `sizes` to `{size, stock: 0}`).
- Update `PRODUCT_LIST_FIELDS` in `src/lib/products/index.js` to include `color sizes` (keep `stock`).

### 2. Shared availability helper (new `src/lib/products/availability.js`)

- `normalizeSizes(product)` — legacy-tolerant.
- `isSizeInStock(product, size)` → `stock > 0`.
- `isProductAvailable(product)` → any size `stock > 0` (if `sizes` empty, fall back to `stock > 0`).
- `availableSizes(product)`.
- Used by product page, cards, quick view, and vendor row.

### 3. Vendor form — per-size stock (`vendor-product-form.jsx`)

- Replace the single `stock` TextField (`:239-249`) with:
  - A `color` input (name `color`).
  - A **sizes editor**: repeatable rows of `{size, stock}` with add/remove, pre-populated from `product.sizes`. Provide sensible default size set (`S,M,L,XL,XXL`) for new products, each stock `0`.
- Update `validationSchema`: replace required `stock` with an optional `color`, and validate `sizes` rows (non-negative integers) via a small resolver; require at least the structural shape but allow all-zero stock.
- Update `toFormValues` to map `color` and `sizes` (from `product.sizes`, legacy array → zeros).
- Update submit payload (`:123-138`): send `color`, `sizes` (numbers), and **omit** raw `stock` (server derives it). Keep other fields unchanged.
- Remove `stock` from `ERROR_MESSAGES` required path if now unused; add `sizes_invalid` message.

### 4. Vendor list — show per-size/derived stock (`vendor-product-row.jsx`, `vendor-products.jsx`)

- Replace raw `{product.stock}` (`:108`) with derived total plus a compact per-size summary or a "Not available" chip when `!isProductAvailable(product)`.
- `vendor-products.jsx` `rows` mapping: add `stock` = derived total for sorting.

### 5. Product page — Color + Size selector (replace `product-variant-selector.jsx`)

- Delete dependence on `src/data/product-variants.js`. Rewrite `ProductVariantSelector` (rename or keep path) to accept `product`.
- Render:
  - **Color**: display the product's `color` (read-only label/chip; no color switching since single color). If empty, omit.
  - **Size**: chips from `product.sizes`; a size with `stock <= 0` is `disabled` and visually muted. Selected size tracked in component state (not URL, since it now gates cart) and lifted via callback to `ProductIntro` / `AddToCart`.
- In `product-intro.jsx`:
  - Pass `product` into the selector (`:60`) and own selected-size state.
  - Replace hard-coded `Stock Available` (`:72`) with availability text: in-stock vs. **"Not available"** driven by `isProductAvailable(product)`; optionally show count for the selected size.
  - Pass selected size/color to `AddToCart`.
- In `add-to-cart.jsx`:
  - Accept `selectedSize`/`color`; disable the button until an available size is chosen; disable entirely when product unavailable ("Not available" label).
  - Include `size` and `color` in the `CHANGE_CART_AMOUNT` payload.
- Mirror the same changes in the embedded product page automatically (it reuses `ProductDetailsPageView`).

### 6. Cart identity (`src/contexts/CartContext.jsx`)

- Change dedupe key from `item.id` (`:50`) to a composite key `id + "::" + color + "::" + size` (helper `cartLineKey(item)`); keep `id` field for links.
- Ensure reducer add/update/remove use the composite key consistently; `MiniCartItem` keys and quantity handlers already pass the whole item through — update `mini-cart.jsx` key to `cartLineKey`.
- Remove/neutralize `INITIAL_CART` demo lines (they have no size and will dehydrate checkout); start empty. Confirm header cart count and mini-cart still render the empty state.
- Show size/color on the cart line (`mini-cart/components/cart-item.jsx`) and checkout summary (`checkout-summery.jsx`) for clarity.

### 7. Cards / quick view — route to product page

- `product-card-8/hover-actions.jsx` `handleAddToCart` (`:45-60`): replace direct dispatch with `push('/products/' + slug)` (respect embed navigation) so the shopper picks a size. Keep favorite/quick-view unchanged.
- `quick-view.jsx` Add to Cart (`:44-56`): navigate to `/products/[slug]` instead of dispatching; label accordingly.
- Optionally show a "Sold out"/"Not available" badge on `ProductCard8` driven by `isProductAvailable(product)` (product passed through `product-grid.jsx`).

### 8. Checkout — validate stock + server prices (`src/app/api/checkout/payment-intent/route.js`, `src/lib/stripe/cart.js`)

- Extend `normalizeCartItems` to accept and validate `color` (string, optional) and `size` (string, optional-but-required for sized products) and return them.
- In the route: after normalizing items, `connectDB()`, load each referenced product by id (batch `Product.find({_id: {$in}})`), and for each item:
  - Resolve unit price from **DB** (`salePrice` if lower, else `price`) — ignore client `price`.
  - Verify the requested size exists with `stock >= qty` (and color matches product color if set); collect failures.
  - If any item fails → return `409 { error: "insufficient_stock", items: [...], }`.
- Recompute `amount` from DB prices via existing `calculateCartAmount`; persist the resolved (server) prices/color/size into the `Order` items so the webhook has authoritative data.
- Keep `MINIMUM_PAYMENT_AMOUNT` check.

### 9. Webhook — atomic per-size decrement (`src/app/api/webhooks/stripe/route.js`)

- On `payment_intent.succeeded`: before/after setting status, load the `Order` by `paymentIntentId`, then for each resolved item atomically decrement the size:
  - `Product.updateOne({_id, "sizes.size": size, "sizes.stock": {$gte: qty}}, {$inc: {"sizes.$.stock": -qty, stock: -qty}})`.
  - If `modifiedCount === 0`, log an oversell warning (do not throw the whole webhook; still mark paid). Record which size oversold.
- Make it idempotent: only decrement when the order transitions `pending → paid` (use the update result / a `stockDecremented` flag on the order); guard against Stripe redelivery.
- Import availability/size helpers; keep best-effort `try/catch` so a Mongo hiccup does not 500 the webhook.

### 10. Seed script (`scripts/seed-goat-collection.mjs`)

- Change `fields.sizes` from `["S","M",...]` to `[{size, stock}]` (default stock e.g. 0 or a small demo quantity per product — confirm at implementation; recommend a few units so the storefront is not fully "Not available").
- Keep `color`; set derived `stock = Σ sizes.stock`.

## Files to touch (summary)

- `src/lib/products/fields.js`, `src/lib/products/index.js`, new `src/lib/products/availability.js`
- `src/pages-sections/vendor-dashboard/products/vendor-product-form.jsx`, `vendor-product-row.jsx`, `page-view/vendor-products.jsx`
- `src/pages-sections/product-details/product-intro/product-variant-selector.jsx` (rewrite), `product-intro.jsx`, `add-to-cart.jsx`
- `src/contexts/CartContext.jsx`, `src/pages-sections/mini-cart/mini-cart.jsx`, `mini-cart/components/cart-item.jsx`, `checkout-alternative/checkout-summery/checkout-summery.jsx`
- `src/components/product-cards/product-card-8/hover-actions.jsx`, `product-card.jsx`, `src/app/@modal/(.)products/[slug]/view/quick-view.jsx`
- `src/lib/stripe/cart.js`, `src/app/api/checkout/payment-intent/route.js`, `src/app/api/webhooks/stripe/route.js`, `src/models/Order.model.js`
- `scripts/seed-goat-collection.mjs`
- Delete or stop importing `src/data/product-variants.js`.

## Risks / edge cases

- **Legacy products** with `sizes: ["S","M",...]` strings or no sizes → normalize to `{size, stock:0}`; they will read as "Not available" until a vendor sets stock. Call out in rollout.
- **Derived vs scalar `stock`** divergence: always recompute on write; never accept client `stock` while `sizes` present.
- **Concurrent buyers:** pre-check at intent + atomic `$gte`-guarded `$inc` at webhook. True race still possible but the guarded update prevents negative stock.
- **Abandoned payments:** no hold, so a size can oversell between intent and webhook; webhook logs oversell rather than failing payment (decide notification/handling at implementation).
- **Add-to-cart from mini-cart "Checkout Now"** now depends on cart lines carrying prices; ensure cart still uses client price for display but checkout recomputes server-side.
- **Embedded storefront** (`src/app/embed/...`) shares components — verify the selector renders there too.

## Validation

- `npm run lint` (or project's lint script) and a production build (`next build`) succeed.
- Vendor: create a product with color + per-size stock; edit one size to 0; list shows derived total and "Not available" only when all sizes 0.
- Product page: size with 0 is disabled; selecting an available size enables Add to Cart; all-zero → "Not available" and Add to Cart disabled; color shows.
- Cart: S and M of same product are separate lines; quantity updates target the correct line; mini-cart/checkout summary show size.
- Checkout: attempt with a size at stock 0 → `409`; valid purchase → Stripe test payment → webhook decrements exactly the purchased size and `stock` total; redelivered webhook does not double-decrement.
- Cards/quick view: "+" and Add to Cart navigate to the product page.

## Out of scope

- Multiple colors per product / per-color images.
- Reserving stock at add-to-cart with expiry.
- Customer-facing stock-reservation notifications or restock emails.
