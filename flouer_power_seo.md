# SEO & Technical Audit: flourpowerbakery.ae

Audit of `https://www.flourpowerbakery.ae/` — fetched the homepage, all internal routes, response headers, `robots.txt`/sitemap, and parsed the head/RSC output. The site is a Next.js (App Router, Vercel) build with server-rendered content. One fatal SEO problem plus several serious gaps.

---

## Critical — nothing can rank right now

### 1. Every page is `noindex, nofollow`

All 13 routes return `<meta name="robots" content="noindex, nofollow"/>` (homepage, `/shop`, `/about`, `/faq`, product pages…). This removes the entire site from Google/Bing and stops internal link equity from flowing. This is almost certainly a pre-launch flag left on in global metadata ("Shop opening soon" is live on the homepage).

**Fix:** remove the global `robots: { index: false, follow: false }` and default to indexable, gated by environment.

### 2. `robots.txt` returns 404

`https://www.flourpowerbakery.ae/robots.txt` → 404 (the app 404 page). No crawl directives, no sitemap pointer.

**Fix:** add `app/robots.ts`.

### 3. `sitemap.xml` returns 404

Also 404. Products and static pages have no discovery file.

**Fix:** add `app/sitemap.ts` (include `/`, `/shop`, all `/shop/*`, `/about`, `/delivery`, `/faq`, `/christmas`).

---

## High — standard SEO tags missing on every page

Parsed counts across all pages: `meta description` = 0, `rel=canonical` = 0, `og:*` = 0, `twitter:*` = 0, `application/ld+json` = 0.

### 4. No meta descriptions

Google writes its own snippets; hurts CTR.

### 5. No canonical URLs

Apex→www and http→https redirect correctly, but there is no self-referencing canonical to consolidate signals.

### 6. No Open Graph / Twitter cards

Links shared to WhatsApp/Instagram render with no image/description (important for a bakery relying on social).

### 7. No structured data (LD-JSON)

Zero on every page. For a Dubai bakery plus product catalog this is a big miss.

Recommended — root layout (`Bakery` + `WebSite`/`Organization`):

```json
{
  "@context": "https://schema.org",
  "@type": "Bakery",
  "@id": "https://www.flourpowerbakery.ae/#bakery",
  "name": "Flour Power Sourdough Bakery",
  "url": "https://www.flourpowerbakery.ae/",
  "image": "https://www.flourpowerbakery.ae/img/signature-cutout-800-bd039826.webp",
  "logo": "https://www.flourpowerbakery.ae/icon.png",
  "telephone": "+971509642522",
  "priceRange": "AED",
  "areaServed": { "@type": "City", "name": "Dubai" },
  "sameAs": ["https://www.instagram.com/flourpowerbakerydubai"]
}
```

Product pages (`Product` + `BreadcrumbList`) — the page already shows `AED 30`, `900 g`, ingredients and allergens, so the data exists:

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Signature Sourdough",
  "image": ["https://www.flourpowerbakery.ae/img/signature-800-01919cdb.webp"],
  "description": "Our everyday sourdough, with a golden crust, a soft centre and a balanced blend of white and wholewheat flour.",
  "sku": "signature-sourdough",
  "weight": { "@type": "QuantitativeValue", "value": 900, "unitCode": "GRM" },
  "brand": { "@type": "Brand", "name": "Flour Power" },
  "offers": {
    "@type": "Offer",
    "priceCurrency": "AED",
    "price": "30.00",
    "availability": "https://schema.org/InStock",
    "url": "https://www.flourpowerbakery.ae/shop/signature-sourdough"
  }
}
```

Also add `FAQPage` on `/faq` (content already exists) and `BreadcrumbList` on product pages. Note: `Product` rich results require offers/availability; since ordering is "opening soon," decide whether to mark `Availability`/`PreOrder` correctly rather than claiming `InStock`.

---

## Medium — technical / performance / best practices

### 8. HTML is uncacheable

Every document sends `cache-control: private, no-cache, no-store, max-age=0, must-revalidate` and `x-vercel-cache: MISS`. Public pages should be CDN-cacheable (`s-maxage` + `stale-while-revalidate`), otherwise every crawl/hit re-renders and TTFB/CWV suffer. Static assets are correctly `public, max-age=31536000, immutable` (good).

### 9. Images not optimized

- No `srcset`/`sizes` anywhere; no `/_next/image` usage — every device gets a fixed 800px asset.
- Meaningful product-card images use `alt=""` (signature, seeds, olive, walnut, crozonac) even though they link to products. Only the hero/product-main images have good alt. Logos being empty is fine (decorative, adjacent text).
- `logo-primary-green.png` is 121 KB and `icon.png` 73 KB — logos should be SVG or tuned PNGs.
- Use `next/image` with `sizes`, `priority` on the LCP hero.

### 10. Heavy JS for a brochure site

~600 KB of uncompressed JS chunks plus ~52 KB CSS for a handful of marketing pages. TTFB measured ~430 ms. Trim unused client components / lazy-load below-the-fold interactive bits.

### 11. Thin / pre-launch content

Product pages have ~1,000 chars of visible text (much of it nav/footer); homepage says "Shop opening soon." Unique editorial copy (baker story, sourdough process, Dubai delivery areas) will matter for non-brand queries.

### 12. Local SEO signals

No `LocalBusiness`/`Bakery` entity, no NAP consistency in markup, no opening hours/geo. Pair the JSON-LD with a Google Business Profile and consistent name/phone/address (the footer shows "FLOUR POWER ARTISAN BAKERY L.L.C · DET licence 1609058").

### 13. Language targeting

`<html lang="en">` only, no `hreflang`. If serving UAE users, consider `en-AE` (and Arabic if added): `alternates.languages`.

---

## What's already correct

- Server-rendered HTML with real `<a href>` links and crawlable text (no JS-only content).
- Proper 404 status on unknown URLs; correct `301`s: http→https and apex→www.
- One `<h1>` per page, sensible heading hierarchy, `<title>` tags unique and well-sized.
- `width`/`height` on images (prevents CLS), `loading=lazy` below the fold.
- Strong security headers: CSP with nonce + `strict-dynamic`, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.

---

## Fix order

1. Remove global `noindex,nofollow` (and confirm via Search Console URL Inspection after deploy).
2. Ship `robots.txt` + `sitemap.xml`.
3. Add description, canonical, OG/Twitter, and `metadataBase`.
4. Add JSON-LD (`Bakery`, `Product`, `BreadcrumbList`, `FAQPage`).
5. Add `srcset`/`next/image`, fix product-card alt text, compress logos.
6. Allow CDN caching of HTML; trim JS.
7. Expand content and wire up a Google Business Profile for local queries.

The `noindex` tag alone accounts for ~100% of the current ranking failure; the rest are compounding issues that will cap performance once indexing is enabled.
