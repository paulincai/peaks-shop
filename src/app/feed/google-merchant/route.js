import {
  CURRENCY,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  STORE_NAME,
  absoluteUrl,
  productUrl,
} from "lib/seo/site";
import { cleanHeader } from "lib/seo/structured-data";
import { getShopBySlug } from "lib/shops";
import { getStoreSettings } from "lib/store-settings";
import { STOREFRONT_SHOP_SLUG, listStorefrontFeedProducts } from "lib/products";
import { isProductAvailable } from "lib/products/availability";
import { toStorefrontProduct } from "lib/products/fields";

// Google Merchant Center product feed. Shopping ads and free listings require
// a feed even when the catalogue is also present in the sitemap. Read at request
// time so a published product reaches Merchant Center without a redeploy.
export const dynamic = "force-dynamic";

const HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control":
    "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
};

const XML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function xml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => XML_ESCAPES[character],
  );
}

function money(value) {
  return `${(Number(value) || 0).toFixed(2)} ${CURRENCY}`;
}

function truncate(value, max) {
  const text = String(value || "").trim();

  if (text.length <= max) return text;

  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function humanCategory(value) {
  const text = String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "";

  return text.replace(/\b[a-z]/g, (character) => character.toUpperCase());
}

function shippingBlock(settings) {
  return `<g:shipping><g:country>AE</g:country><g:service>Standard</g:service><g:price>${xml(money(settings?.shippingCharge))}</g:price></g:shipping>`;
}

function variantsFor(product) {
  const sizes = Array.isArray(product.sizes)
    ? product.sizes.filter((entry) => entry && entry.size)
    : [];

  if (sizes.length === 0) {
    return [{ size: "", stock: null, available: isProductAvailable(product) }];
  }

  return sizes.map((entry) => ({
    size: entry.size,
    stock: Number(entry.stock) || 0,
    available: (Number(entry.stock) || 0) > 0,
  }));
}

function feedItemsForProduct(product, settings) {
  if (!product?.slug || !product?.name || !product?.images?.length) return [];

  const variants = variantsFor(product);
  const hasVariants = variants.some((variant) => variant.size);
  const link = productUrl(product.slug);
  const image = absoluteUrl(product.images[0]);
  const additionalImages = product.images.slice(1, 11).map(absoluteUrl);
  const title = truncate(product.name, 150);
  const description = truncate(
    cleanHeader(product.description) ||
      `${product.name} from the official ${SITE_NAME} store.`,
    5000,
  );
  const regularPrice = product.originalPrice ?? product.price;
  const salePrice = product.originalPrice != null ? product.price : null;
  const brand = product.brand || SITE_NAME;
  const category = humanCategory(product.categories?.[0]);
  const shipping = shippingBlock(settings);

  return variants.map((variant) => {
    const id = variant.size ? `${product.id}-${variant.size}` : product.id;
    const availability = variant.available ? "in_stock" : "out_of_stock";

    return [
      "<item>",
      `<g:id>${xml(id)}</g:id>`,
      `<g:title>${xml(title)}</g:title>`,
      `<g:description>${xml(description)}</g:description>`,
      `<g:link>${xml(link)}</g:link>`,
      `<g:image_link>${xml(image)}</g:image_link>`,
      ...additionalImages.map(
        (url) =>
          `<g:additional_image_link>${xml(url)}</g:additional_image_link>`,
      ),
      `<g:availability>${availability}</g:availability>`,
      `<g:price>${xml(money(regularPrice))}</g:price>`,
      ...(salePrice != null
        ? [`<g:sale_price>${xml(money(salePrice))}</g:sale_price>`]
        : []),
      "<g:condition>new</g:condition>",
      `<g:brand>${xml(brand)}</g:brand>`,
      "<g:identifier_exists>no</g:identifier_exists>",
      `<g:google_product_category>${xml("Apparel & Accessories > Clothing")}</g:google_product_category>`,
      ...(category
        ? [`<g:product_type>${xml(category)}</g:product_type>`]
        : []),
      ...(product.color ? [`<g:color>${xml(product.color)}</g:color>`] : []),
      ...(variant.size ? [`<g:size>${xml(variant.size)}</g:size>`] : []),
      ...(hasVariants
        ? [`<g:item_group_id>${xml(product.id)}</g:item_group_id>`]
        : []),
      shipping,
      "</item>",
    ].join("");
  });
}

export async function GET() {
  try {
    const [products, shop, settings] = await Promise.all([
      listStorefrontFeedProducts(),
      getShopBySlug(STOREFRONT_SHOP_SLUG).catch(() => null),
      getStoreSettings(),
    ]);

    const items = products
      .map((product) => toStorefrontProduct(product, shop))
      .flatMap((product) => feedItemsForProduct(product, settings));

    const feed = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
      "<channel>",
      `<title>${xml(STORE_NAME)}</title>`,
      `<link>${xml(`${SITE_URL}/`)}</link>`,
      `<description>${xml(SITE_DESCRIPTION)}</description>`,
      ...items,
      "</channel>",
      "</rss>",
    ].join("\n");

    return new Response(feed, { headers: HEADERS });
  } catch (error) {
    console.error("[feed] Failed to build Google Merchant feed:", error);

    return new Response("Product feed temporarily unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "3600",
      },
    });
  }
}
