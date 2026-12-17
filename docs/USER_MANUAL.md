# Peaks Shop (Touriel Store) — Vendor & API User Manual

This manual is for **shop owners, vendor staff and API consumers** using Peaks Shop
(the Touriel Store storefront and vendor dashboard). It covers day-to-day shop
operations, the **Reports** page, **API Keys** and the read-only **Shop API v1**
used by integrations such as Touriel Sports / Peaks Sports Business Planner.

> Developer/architecture notes are in [`README.md`](../README.md). Technical
> reference for the API endpoints is summarized in section 9 below.

---

## 1. Signing in and choosing your shop

1. Open the storefront URL and choose **Sign in**. You are redirected to the
   Touriel OIDC sign-in page.
2. After sign-in, vendors land on their shop workspace at
   `/vendor/<shopSlug>` (for example `/vendor/peaks-sports`). The vendor layout
   checks that you are an owner or admin of that shop.
3. To create another shop, use **Create Shop** in the sidebar.

The vendor sidebar is organised under **Shop Owner**:

| Menu | What it is for |
|---|---|
| **Point of Sale** | In-person sales at the counter |
| **Dashboard** | Real-time overview of online + POS sales, profit, top products and stock |
| **Products** | Product list and create/edit product |
| **Sales** | Completed POS sale list (receipts) |
| **Categories** | Product categories |
| **Earnings** | Earning history, payouts, payout requests and payout settings |
| **Refund Request** | Customer refund requests |
| **Reviews** | Product reviews moderation and shop replies |
| **Reports** | Sales reporting by month, channel and product |
| **Shop Setting** | Shop name, phone, category, description and address |
| **API Keys** | Create, inspect and revoke read-only Shop API keys |
| **Support Tickets** | Customer support conversations |
| **Account Settings / Site Settings** | Account preferences and store settings |
| **Visit Store / Logout** | Open the storefront or sign out |

---

## 2. Shop setup

### Shop Setting
Set the public shop details customers see: **Shop Name** (required), **Shop Phone**,
**Category** (select), **Description** (optional) and **Shop Address**. Save to
update the storefront.

### Site Settings
Store-wide configuration includes:
- **Shipping and VAT** — VAT rate (UAE default 5%; prices already include VAT),
  shipping charge, and local/national delivery estimates. The VAT rate is used to
  carve VAT out of online orders and POS sales in Reports and the API.
- **POS lock** — optionally require a 4-digit PIN whenever the Point of Sale is
  opened. The PIN is stored hashed and can be changed from the same form.
- Store branding, social links, top bar and footer content.

---

## 3. Products and categories

- **Products → Product List** shows your shop’s products.
- **Create Product** / edit: name, category, description, stock, tags, regular
  price, sale price, images, sizes/colors and published state.
- **Sizes / variants** carry their own stock; total stock and per-size stock are
  reflected in the shop API inventory feed.
- **Categories** lets you list and create categories.
- **Reviews** lets you publish/hide customer reviews and attach or clear a shop
  reply.

---

## 4. Point of Sale (POS)

Use **Point of Sale** for in-person sales:

1. If the POS lock is enabled, enter your 4-digit PIN.
2. Add products to the cart and adjust quantities.
3. Choose a charge method:
   - **Cash** — no card fee;
   - **Card** — processes a card payment (Stripe) for the cart amount; card fee
     is 3% of gross sales in reporting;
   - **Other** — no card fee.
4. Optionally enter a customer email.
5. Choose **Charge** to complete the sale. A confirmation is shown and the sale
   appears under **Sales** and in reports/dashboards as channel **POS**.

POS sales are attributed to the time they were rung up. POS has no shipping cost.
Cash/other payments incur no card fee; card payments incur 3%. Only `paid` sales
count in reporting; recorded giveaways and canceled sales are excluded.

---

## 5. Sales page

**Sales** lists completed POS sales with their sale number, items, charge method,
amount and time. Online orders are visible in the storefront order screens and are
included in Reporting, the Dashboard and the API as channel **Online**.

---

## 6. Reports

Open **Reports** (`/vendor/<shopSlug>/reports`). Use the **Year** selector to switch
between years (defaults to the current Asia/Dubai business year).

### What is included
- **Online** paid orders attributed to this shop. A line belongs to this shop if
  its snapshotted `shopSlug` matches, or for older orders if its product belongs to
  this shop.
- **POS** paid sales for this shop.
- Only this shop’s lines count on multi-shop orders; the fixed AED 25 shipping cost
  per online package is split pro-rata across **all** units in the order, so it is
  never double-counted between shops.
- Dates use the **business date** in `Asia/Dubai` (fixed UTC+4): online orders use
  the paid time (falling back to creation time); POS uses the sale creation time.
- VAT is carved out of VAT-inclusive prices using the store’s **VAT (%)** setting
  (default 5%). Legacy rows without a saved list price fall back to the paid price,
  so their discount reads as zero.

### Page contents
- **This month** card (or **Best month** when viewing a past year): gross sales,
  net revenue (ex VAT), discounts, units and transactions, with deltas vs the
  previous month when viewing the current month.
- **Total <year>** card: gross sales, net revenue (ex VAT), discounts + discount
  rate, VAT, units, transactions, average order value, and deltas vs the previous
  year when prior-year data exists.
- **Month by month** table: for every month of the year — gross sales, discounts,
  net revenue, VAT, units and transactions. The current month is highlighted in
  the current year.
- **Channel split**: online vs in-person (POS) gross sales, net revenue, units and
  transactions.
- **Top products**: product, units, gross sales, discounts and net revenue.
- Buttons to jump to **POS Sales**, **API Keys** and the **Dashboard**.

### Metric definitions
| Metric | Definition |
|---|---|
| Gross list | Σ (list/shelf unit price × quantity) before discounts |
| Discount | Σ max(0, list value − paid value); discount rate = discount ÷ gross list |
| Gross sales | What the customer paid, including VAT |
| VAT | Carved out: `gross sales − gross sales / (1 + vatRate / 100)` |
| Net revenue | `gross sales − VAT` (ex VAT) |
| Card fee | 3% of gross sales for card/online payments; 0 for cash/other POS |
| Shipping | AED 25 per online package, pro-rata by units (POS = 0) |
| Profit | `net revenue − card fee − shipping` (no COGS is tracked) |
| Units / transactions | Sold quantity / count of paid transactions |
| Average order value | Gross sales ÷ transactions |

The **Dashboard** uses the same pricing helpers as Reports, so dashboard monthly
totals and Reports/API numbers stay consistent.

### Historical snapshots (operator note)
New orders/sales snapshot the pre-discount list price and (for orders) the owning
shop slug, so discounts and deleted products are preserved. For historical rows
created before this migration, an administrator can run:

```bash
npm run sales:backfill           # dry run — shows what would change
npm run sales:backfill -- --apply  # write the snapshot values
```

The backfill fills missing `shopSlug` from the product and missing `listPrice`
from the product’s current price when it is higher than the paid price, otherwise
the paid price. It is idempotent. **Pre-migration list prices are approximate;**
sales captured after the migration are exact.

---

## 7. API Keys

**API Keys** creates read-only credentials for external reporting consumers (for
example the Peaks Sports Business Planner’s **Actuals → eCommerce → Touriel Store**
source). Only shop owners/admins can manage keys.

### Creating a key
1. Open **API Keys** and choose **Create API key**.
2. Enter a descriptive **Key name** (for example “Touriel Sports reporting”) and
   optionally an **Expires on** date.
3. Choose **Create key**.
4. The full key is displayed **once** (`pks_<8-char prefix>_<secret>`). Copy it
   immediately and store it securely — it cannot be recovered later.

Each key has read-only scopes: `read:sales` and `read:inventory`.

### Listing and status
The list shows name, created-by name, key prefix (`pks_<prefix>_…`), scopes,
created date, last used date and status:
- **Active** — usable;
- **Revoked** — permanently disabled;
- **Expired** — past its expiry date.

Only a SHA-256 hash of the key is stored, alongside its prefix and metadata. The
plaintext is never stored or shown again.

### Revoking
Choose **Revoke** on an active key and confirm. Revocation takes effect
immediately: API requests using that key return `403 api_key_revoked`.

### Security tips
- Create one key per consumer/system so you can revoke independently.
- Set an expiry for temporary integrations.
- Revoke keys you no longer need; never paste keys into shared documents or public
  chats.
- If a key might be exposed, revoke it and create a replacement.

---

## 8. Connecting the shop to the Peaks Sports Business Planner

1. In peaks-shop, create an API key under **API Keys** and copy it.
2. In the planner, open **Actuals → eCommerce → Sources → Add source → Touriel
   Store**.
3. Enter the store **Base URL**, the **Shop slug** (e.g. `peaks-sports`) and the
   API key, set **FX to AED** (1 when the store currency is AED), optionally choose
   a **Sync sales from** date, then **Test connection** and save.
4. Click **Sync now**. The planner mirrors inventory and paid transactions from
   the API and shows them in Overview, Sales and Inventory.

If you revoke the key in peaks-shop, the planner’s next sync fails with a clear
“API key or token was rejected” error until you edit the source with a new key.

---

## 9. Shop API v1 (read-only)

Base URL: your storefront origin, e.g. `https://store.example.com`.
All endpoints require a shop API key; the **shop is derived from the key only** —
never pass a shop slug in the query or body.

### Authentication
Send either header:

```http
Authorization: Bearer pks_xxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

or:

```http
x-api-key: pks_xxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

All responses are `Cache-Control: no-store` JSON. Amounts are in the store currency
returned by `GET /api/v1/shop`, dates/times are UTC ISO strings plus a
`businessDate` (`YYYY-MM-DD`) in `Asia/Dubai`.

### Errors
Errors are JSON `{ "error": "code" }`:

| HTTP | Code | Meaning |
|---|---|---|
| 401 | `unauthorized` | No key supplied |
| 401 | `invalid_api_key` | Malformed or unknown key |
| 403 | `api_key_revoked` | Key was revoked |
| 403 | `api_key_expired` | Key passed its expiry date |
| 403 | `shop_suspended` / `shop_not_found` | Shop is not active or missing |
| 400 | `invalid_date` / `invalid_range` / `range_too_long` / `invalid_year` / `invalid_channel` / `invalid_product` / `invalid_limit` / `invalid_cursor` / `invalid_updated_since` | Invalid query input |

Pagination is cursor-based; always pass the returned `nextCursor` back unchanged.
A range may be at most **400 days** (inclusive); page sizes default to 50 and are
capped at 100.

### `GET /api/v1/shop`
Shop metadata and defaults.

```json
{
  "shop": { "slug": "peaks-sports", "name": "Peaks Sports", "status": "active" },
  "currency": "AED",
  "vatRate": 5,
  "timezone": "Asia/Dubai",
  "apiVersion": "v1"
}
```

### `GET /api/v1/shop/sales/report`
Query: `?year=YYYY` **or** `?from=YYYY-MM-DD&to=YYYY-MM-DD` (defaults to the current
year; omit both for the current year; `year` and `from`/`to` cannot be combined).

Returns the same report as the vendor Reports page:

```json
{
  "shop": { "slug": "peaks-sports", "name": "Peaks Sports" },
  "range": { "from": "2026-01-01", "to": "2026-12-31", "label": "2026" },
  "totals": {
    "grossList": 0, "discount": 0, "grossSales": 0, "vat": 0,
    "netRevenue": 0, "cardFee": 0, "shipping": 0, "profit": 0,
    "units": 0, "transactions": 0, "discountRate": 0, "averageOrderValue": 0
  },
  "months": [{ "key": "2026-01", "label": "Jan", "...": "same totals fields" }],
  "currentMonth": {
    "key": "2026-12", "label": "Dec", "...": "same totals fields",
    "previousMonth": { "key": "2026-11", "label": "Nov", "...": "same totals fields" }
  },
  "yearToDate": { "from": "2026-01-01", "to": "2026-12-17", "...": "same totals fields" },
  "byChannel": [{ "channel": "online", "...": "same totals fields" }],
  "byProduct": [
    { "productId": "...", "title": "Tee", "sku": "...", "units": 2,
      "grossList": 100, "discount": 10, "grossSales": 90, "netRevenue": 85.71 }
  ]
}
```

- `months` always has one bucket per calendar month overlapping the range (12 for a
  full year).
- `currentMonth` is populated only when today’s Dubai business month overlaps the
  range (otherwise `null`); it includes the previous calendar month for comparison.
- `yearToDate` is Jan 1 – today of today’s Dubai business year when that year
  overlaps the range, otherwise `null`.
- Totals include fees and profit; per-month and YTD buckets also carry the same
  totals fields.

### `GET /api/v1/shop/sales/transactions`
Query: `from`, `to` (both optional; default = current year, max 400 days),
`channel` (`online` | `pos`), `productId`, `cursor`, `limit` (default 50, max 100).

Response: `{ "transactions": [...], "nextCursor": "...", "hasMore": true|false }`,
newest first, cursor ordered by `(occurredAt, channel, id)` descending. Each
transaction includes:

```json
{
  "id": "...", "channel": "online", "chargeMethod": "card",
  "occurredAt": "2026-03-05T10:15:00.000Z", "businessDate": "2026-03-05",
  "currency": "AED", "units": 2,
  "grossList": 200, "discount": 20, "grossSales": 180,
  "vat": 8.57, "netRevenue": 171.43, "cardFee": 5.4, "shipping": 25, "profit": 141.03,
  "items": [
    {
      "productId": "...", "title": "Tee", "sku": "...", "size": "M", "color": "Blue",
      "qty": 2, "listUnitPrice": 100, "unitPrice": 90, "discountUnit": 10,
      "lineGrossList": 200, "lineDiscount": 20, "lineNet": 180
    }
  ]
}
```

No customer PII (email/address), staff identities or raw notes are returned.

### `GET /api/v1/shop/inventory`
Query: `updatedSince` (ISO date or date-time; returns products updated at/after
that time), `cursor`, `limit` (default 50, max 100).

Returns **all products for your shop, including unpublished ones**, ascending by
`updatedAt` then id:

```json
{
  "products": [
    {
      "id": "...", "name": "Race Tee", "slug": "race-tee", "sku": "...",
      "price": 100, "salePrice": 90, "stock": 12,
      "sizes": [{ "size": "S", "stock": 4 }, { "size": "M", "stock": 8 }],
      "categories": ["Apparel"], "brand": "Peaks", "published": true,
      "updatedAt": "2026-03-01T08:00:00.000Z"
    }
  ],
  "nextCursor": null,
  "hasMore": false
}
```

`price` and `salePrice` are the current shelf prices in store currency; `stock` is
the total across sizes.

### Example requests

```bash
KEY="pks_xxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
BASE="https://store.example.com"

curl -s "$BASE/api/v1/shop" -H "Authorization: Bearer $KEY"

curl -s "$BASE/api/v1/shop/sales/report?year=2026" -H "Authorization: Bearer $KEY"

curl -s "$BASE/api/v1/shop/sales/transactions?from=2026-01-01&to=2026-03-31&limit=50" \
  -H "Authorization: Bearer $KEY"

curl -s "$BASE/api/v1/shop/inventory?updatedSince=2026-01-01&limit=100" \
  -H "Authorization: Bearer $KEY"
```

---

## 10. Troubleshooting

| Symptom | What to check |
|---|---|
| API returns 401 | Key missing, mistyped, or not sent as `Authorization: Bearer <key>` / `x-api-key`. |
| API returns 403 `api_key_revoked` / `api_key_expired` | Create a new key (or edit the planner source with the new key). |
| API returns 403 `shop_suspended` | The shop must have status `active`. |
| Reports totals look low | Check the selected **Year**, that transactions are `paid`, and that POS vs online channel is what you expect. Multi-shop orders only include your lines. |
| Discount shows zero for old sales | The sale predates list-price snapshots; run the backfill script (section 6) or treat historical discounts as approximate. |
| VAT looks different | Check **Site Settings → Shipping and VAT → VAT (%)**; prices are VAT-inclusive and VAT is carved out. |
| POS won’t charge by card | Card payment requires the minimum Stripe payment amount; use Cash/Other or add items. |
| POS is locked | Enter the 4-digit POS PIN; if it is not configured, set it in **Site Settings → POS lock**. |
| Background sync in planner fails | Test the connection in the planner, confirm the key is Active in **API Keys**, and confirm the base URL reaches `/api/v1/shop`. |

---

## 11. Known limitations

- **API is read-only** — there are no write endpoints for products, orders or
  inventory in v1.
- **One store currency** — the API reports the store currency; conversion to AED
  is performed by the consumer (the planner uses the source’s FX rate).
- **Payout/refund netting** — reports and the API include paid orders/sales; refunds
  and returns are not netted.
- **COGS** is not tracked; profit is net revenue less card fees and shipping.
- **Historical discounts** before the snapshot migration are approximated by the
  best-effort backfill.
- **No scheduled sync** inside peaks-shop — the consumer pulls data on demand.
