import { ImageResponse } from "next/og";

import { OG_SIZE } from "lib/seo/site";
import { fetchImageDataUri, readPublicImageDataUri } from "lib/og/images";
import { OG_FONTS, homeOgCard, productOgCard } from "lib/og/render";
import {
  STOREFRONT_SHOP_SLUG,
  countStorefrontProducts,
  getStorefrontProduct,
} from "lib/products";
import { toStorefrontProduct } from "lib/products/fields";

export const runtime = "nodejs";

const HOME_HEADERS = {
  "Cache-Control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

const PRODUCT_HEADERS = {
  "Cache-Control":
    "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800",
};

async function loadHero() {
  const options = {
    width: 1270,
    height: 630,
    fit: "cover",
    background: "#07131C",
  };

  return (
    (await readPublicImageDataUri("/hero-merc-marketing.png", options)) ||
    (await fetchImageDataUri("/hero-merc-marketing.png", options))
  );
}

async function loadProductImage(source, options) {
  if (typeof source === "string" && source.startsWith("/")) {
    const local = await readPublicImageDataUri(source, options);

    if (local) return local;
  }

  return fetchImageDataUri(source, options);
}

async function homeImage() {
  const [hero, productCount] = await Promise.all([
    loadHero(),
    countStorefrontProducts(STOREFRONT_SHOP_SLUG).catch(() => 0),
  ]);

  return new ImageResponse(homeOgCard({ hero, productCount }), {
    ...OG_SIZE,
    fonts: OG_FONTS,
    headers: HOME_HEADERS,
  });
}

async function productImage(slug) {
  try {
    const product = await getStorefrontProduct(slug);

    if (product) {
      const client = toStorefrontProduct(product);
      const image = await loadProductImage(client.images[0], {
        width: 800,
        height: 980,
        fit: "contain",
        background: "#FFFFFF",
      });

      return new ImageResponse(productOgCard({ product: client, image }), {
        ...OG_SIZE,
        fonts: OG_FONTS,
        headers: PRODUCT_HEADERS,
      });
    }
  } catch {
    // Fall through to the branded home card rather than returning a broken
    // image when the database is unavailable or the slug no longer exists.
  }

  return homeImage();
}

export async function GET(request) {
  const url = new URL(request.url);
  const type = (url.searchParams.get("type") || "home").toLowerCase();
  const slug = url.searchParams.get("slug");

  if (type === "product" && slug) {
    return productImage(slug);
  }

  return homeImage();
}
