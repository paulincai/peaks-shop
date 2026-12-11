import { unstable_cache } from "next/cache";

import {
  CONTACT_EMAIL,
  CURRENCY,
  MAIN_SITE_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  SOCIAL_PROFILES,
  productPath,
} from "lib/seo/site";
import connectDB from "lib/mongodb";
import { STOREFRONT_SHOP_SLUG } from "lib/products";
import Product from "models/Product.model";

export const dynamic = "force-dynamic";

const loadProducts = unstable_cache(
  async () => {
    await connectDB();

    return Product.find({
      shopSlug: STOREFRONT_SHOP_SLUG,
      published: { $ne: false },
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .select("name slug price salePrice categories")
      .lean();
  },
  ["storefront-llms-products"],
  { revalidate: 3600, tags: ["storefront-products"] },
);

function priceLabel(value) {
  const amount = Number(value) || 0;

  return `${CURRENCY} ${amount.toFixed(2)}`;
}

function productLine(product) {
  if (!product?.slug || !product?.name) return null;

  const onSale =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.price;
  const price = onSale ? product.salePrice : product.price;
  const category = Array.isArray(product.categories)
    ? product.categories[0]
    : product.categories;

  return `- [${product.name}](${SITE_URL}${productPath(product.slug)}) — ${priceLabel(price)}${category ? ` — ${category}` : ""}`;
}

export async function GET() {
  const products = await loadProducts().catch(() => []);

  const lines = [
    `# ${SITE_NAME} Store`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `- Tagline: ${SITE_TAGLINE}`,
    `- Store: ${SITE_URL}/`,
    `- Main site: ${MAIN_SITE_URL}`,
    `- Currency: ${CURRENCY}`,
    `- Contact: ${CONTACT_EMAIL}`,
    ...SOCIAL_PROFILES.map((url) => `- Instagram: ${url}`),
    "",
    "## Products",
    "",
    ...products.map(productLine).filter(Boolean),
    "",
    "## Main site",
    "",
    `- [Races](${MAIN_SITE_URL}/races)`,
    `- [Events](${MAIN_SITE_URL}/events)`,
    `- [About Peaks Sports](${MAIN_SITE_URL}/about)`,
    `- [Partners](${MAIN_SITE_URL}/partners)`,
    "",
    "## Machine-readable",
    "",
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Robots: ${SITE_URL}/robots.txt`,
    `- Product feed (Google Merchant Center): ${SITE_URL}/feed/google-merchant`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control":
        "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
