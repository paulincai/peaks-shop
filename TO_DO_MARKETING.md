# Marketing & Ecommerce TODO

Last updated: 2026-12-11
Scope: storefront SEO, structured data, customer reviews, acquisition, retention, and Merchant Center.

## Already shipped (for context)

- Product, Organization, WebSite, Store, Breadcrumb, ItemList, shipping, and review structured data.
- Google Merchant Center feed at `/feed/google-merchant`.
- MongoDB-backed product search and filters.
- Real review system with verified-purchase publishing, vendor moderation, replies, and storefront rating summary.
- Sitemap, robots, `llms.txt`, canonical URLs, OG/Twitter cards, and noindex rules for private/template routes.
- GA4 with consent gating and purchase tracking.

## High priority

- [ ] Configure the Merchant Center feed: add `https://<shop-domain>/feed/google-merchant` as a scheduled fetch, verify ownership, and resolve all diagnostics.
- [ ] Add a real return policy and expose it in Product JSON-LD via `Offer.hasMerchantReturnPolicy`. A returns page must exist on the shop domain first.
- [ ] Build indexable collection/category landing pages (for example `/collections/[slug]`) with unique copy, breadcrumbs, `ItemList` JSON-LD, and internal links. Categories currently exist only as product metadata.
- [ ] Start collecting real reviews: send a review-request email after delivery, link directly to the product review form, and do not seed fake reviews.
- [ ] Notify the vendor when a review enters the moderation queue, and show a pending-review badge in the vendor dashboard.
- [ ] Add GTIN/MPN/brand data for products where the manufacturer provides it. The feed currently sends `identifier_exists=no`.
- [ ] Register the site in Google Search Console and Bing Webmaster Tools, submit the sitemap, and monitor rich-result and Merchant Center reports.

## Reviews and social proof

- [ ] Add rate limiting and spam/abuse protection to `/api/reviews`.
- [ ] Add email or dashboard notifications for pending reviews so moderation does not stall.
- [ ] Add platform-admin moderation. The admin review page is currently read-only; vendor moderation is fully wired.
- [ ] Add review pagination, sorting, and rating filters beyond the current first-page list.
- [ ] Consider photo reviews, “helpful” voting, and review summaries by fit/size.
- [ ] Show review counts or ratings on product cards once enough real reviews exist.
- [ ] Validate `AggregateRating` and `Review` markup with Google Rich Results Test after the first published reviews.
- [ ] Decide whether verified-purchase should require a delivered order rather than a paid order.

## Retention and campaigns

- [ ] Choose an ESP (Klaviyo, Mailchimp, etc.) and add a real newsletter signup. The old hardcoded demo modal has been removed.
- [ ] Implement double opt-in, welcome flow, and unsubscribe handling.
- [ ] Implement abandoned-cart and browse-abandonment flows.
- [ ] Add discount-code/coupon support. The storefront currently has no coupon system.
- [ ] Add post-purchase flows: order confirmation, shipping, delivery, review request, and win-back.
- [ ] Consider a loyalty or referral program after the first repeat-purchase data is available.

## Paid acquisition and tracking

- [ ] Add Meta, TikTok, and Pinterest pixels with the same consent gating as GA4.
- [ ] Add product catalog feeds for Meta and Pinterest.
- [ ] Add Google Ads conversion tracking and remarketing.
- [ ] Implement Google Consent Mode v2 if running ads in the EEA/UK.
- [ ] Define a UTM convention and document campaign naming.
- [ ] Add GA4 events for search, filter use, review submission, and review moderation outcomes.

## Content and SEO

- [ ] Write unique category/collection descriptions before publishing those pages.
- [ ] Add an About page, FAQ, size guide, shipping page, and returns page on the shop domain.
- [ ] Add visible breadcrumbs that match the existing BreadcrumbList JSON-LD.
- [ ] Review every product title, meta description, description, and image alt text for search intent.
- [ ] Add internal links between the main Peaks Sports site and the shop, and between collections and products.
- [ ] Add Arabic content and `hreflang` if the shop is targeting Arabic-speaking UAE customers.
- [ ] Consider a journal/blog only if there is a realistic publishing cadence.
- [ ] Periodically review `llms.txt` and the AI-crawler allow list.

## Technical and performance

- [ ] Add a MongoDB text index or Atlas Search when the catalogue grows beyond regex-search scale, and add search analytics.
- [ ] Preconnect/dns-prefetch the CloudFront image CDN and monitor Core Web Vitals (LCP, CLS, INP).
- [ ] Add `priceValidUntil` to sale offers and confirm sale-price handling in Merchant Center.
- [ ] Add automated tests for search filters and review moderation.
- [ ] Back up and remove the old demo review collections (`adminreviews`, `productreviews`, `reviews`). Live reviews use `shopreviews`.
- [ ] Clean remaining “Bazaar Next.js E-commerce Template” metadata from private dashboard pages. These routes are noindexed, so this is cosmetic.
- [ ] Set the product `brand` field consistently. It is currently empty for storefront products.

## Measurement

- [ ] Define KPIs: search-to-product view, add-to-cart rate, checkout conversion, purchase conversion, review submission rate, and average rating.
- [ ] Link GA4, Search Console, and Merchant Center for a single reporting view.
- [ ] Add a weekly review of search terms, top landing pages, zero-result searches, and Merchant Center disapprovals.
- [ ] Track review volume and average rating per collection.
