# Peaks Shop (Touriel Store)

Next.js storefront, vendor dashboard and POS for the Peaks Sports shop, backed by
MongoDB (Mongoose). Vendors manage products, in-person POS sales and a per-shop
read-only API for external reporting consumers such as Touriel Sports Actuals.

## Documentation

- **User manual** (vendors, POS, reports, API keys and the Shop API v1 consumer guide): [`docs/USER_MANUAL.md`](./docs/USER_MANUAL.md)

## Commands

```bash
npm run dev            # next dev --port 3012
npm run build          # production build
npm run lint           # ESLint
npm run sales:backfill -- --apply   # snapshot backfill (dry-run by default)
```

Secrets load from `secrets/secrets.json` (see `.env.example`); `MONGODB_URI`,
`AUTH_SECRET` and the Stripe/OIDC variables are required for the full app.

## Sales reports

- **Vendor → Reports** (`/vendor/[shopSlug]/reports?year=YYYY`) shows month-by-month
  gross sales, discounts, net revenue, VAT, units and transactions, plus channel
  split, top products, this-month comparison and prior-year deltas.
- Online paid `Order`s and in-person paid `Sale`s are normalized by
  `src/lib/reports/sales.js` using one pricing model: VAT carved out of inclusive
  prices at `StoreSetting.vatRate`, 3% card fee on card/online payments, AED 25
  shipping per online package split pro-rata across all units in the order, and
  business dates bucketed in `Asia/Dubai`.
- Online lines are attributed to a shop by the snapshotted `item.shopSlug`, falling
  back to the shop's product ids for legacy rows. A multi-shop order only counts
  this shop's lines and its pro-rata shipping share.
- `Order.items` snapshots `shopSlug` and `listPrice`; `Sale.items` snapshots
  `listPrice`. Legacy rows fall back to paid price (zero discount). Run
  `scripts/backfill-sales-snapshots.mjs` (`--dry-run` default, `--apply` to write)
  to backfill best-effort historical snapshots (idempotent; pre-migration list
  prices are approximate, new sales are exact).

## Shop API keys

Vendor owners/admins create named, read-only keys under
`/vendor/[shopSlug]/api-keys` (linked from **API Keys** in the vendor nav):

- Token format: `pks_<8-char prefix>_<32-byte base64url secret>`; only the
  SHA-256 hash, prefix and hint metadata are stored. Plaintext is shown once.
- Keys can be revoked immediately, optionally expire, are scoped to one shop and
  only work while the shop is `active`.
- Send `Authorization: Bearer <key>` (or `x-api-key: <key>`). The shop is derived
  from the key only — never from a query param.
- Vendor routes: `GET/POST /api/vendor/api-keys`, `DELETE /api/vendor/api-keys/[id]?shopSlug=`.

## Read-only Shop API v1

All `/api/v1/shop/*` routes are `dynamic = "force-dynamic"`,
`Cache-Control: no-store`, require a valid shop key, return JSON errors
`{ error: code }`, omit customer PII and bound page sizes and date ranges (400 days).

| Endpoint | Description |
|---|---|
| `GET /api/v1/shop` | Shop metadata: `{ shop: { slug, name, status }, currency, vatRate, timezone, apiVersion }` |
| `GET /api/v1/shop/sales/report?year=YYYY` or `?from=YYYY-MM-DD&to=YYYY-MM-DD` | Sales report: `range`, `totals`, `months[]`, `currentMonth` (with `previousMonth`), `yearToDate`, `byChannel[]`, `byProduct[]`. Defaults to the current year. |
| `GET /api/v1/shop/sales/transactions?from=&to=&channel=&productId=&cursor=&limit=` | Paid transactions newest first with line items; cursor over `(occurredAt, channel, id)`; default current year; limit 50 (max 100). |
| `GET /api/v1/shop/inventory?updatedSince=&cursor=&limit=` | All products for the shop including unpublished: id, name, slug, sku, price, salePrice, stock, sizes, categories, brand, published, updatedAt. |

Errors: `401 unauthorized` / `invalid_api_key`, `403 api_key_revoked` /
`api_key_expired` / `shop_suspended`, `400` for invalid dates/ranges/cursors,
`405`/`404` as appropriate.

## Vendor dashboard

`getVendorDashboard` reuses the shared transaction builders from
`src/lib/reports/sales.js` so dashboard monthly numbers cannot drift from Reports
or the API.
