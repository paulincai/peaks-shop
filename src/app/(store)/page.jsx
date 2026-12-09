import StoreHomePageView from "pages-sections/store/page-view";

import JsonLd from "components/seo/json-ld";
import {
  LOCALE,
  OG_HEIGHT,
  OG_WIDTH,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  STORE_NAME,
  ogImageUrl,
  productPath,
} from "lib/seo/site";
import {
  CATALOG_ID,
  buildCollectionPageNode,
  buildGraph,
  buildItemListNode,
  buildStoreNode,
} from "lib/seo/structured-data";
import { getShopBySlug } from "lib/shops";
import { STOREFRONT_SHOP_SLUG, listStorefrontProducts } from "lib/products";

// The catalogue is read from MongoDB, so the home page must not be prerendered
// against seed data at build time.
export const dynamic = "force-dynamic";

const title = `${SITE_NAME} Store — Official Apparel & Gear`;
const description = `${SITE_TAGLINE} Shop official Peaks Sports apparel and gear built for the trail and ready for the everyday.`;
const shareImage = {
  url: ogImageUrl({ type: "home" }),
  width: OG_WIDTH,
  height: OG_HEIGHT,
  alt: `${SITE_NAME} Store — ${SITE_TAGLINE}`,
};

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: LOCALE,
    url: `${SITE_URL}/`,
    siteName: STORE_NAME,
    title,
    description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [shareImage],
  },
};

export default async function StoreHomePage() {
  const [products, shop] = await Promise.all([
    listStorefrontProducts(STOREFRONT_SHOP_SLUG),
    getShopBySlug(STOREFRONT_SHOP_SLUG),
  ]);

  const itemList = buildItemListNode({
    id: CATALOG_ID,
    name: "Peaks Sports collection",
    items: products.map((product) => ({
      name: product.name,
      url: productPath(product.slug),
      image: product.images?.[0],
    })),
  });

  const jsonLd = buildGraph([
    buildStoreNode(shop),
    buildCollectionPageNode({
      name: STORE_NAME,
      description: SITE_DESCRIPTION,
      url: `${SITE_URL}/`,
      itemListId: CATALOG_ID,
    }),
    itemList,
  ]);

  return (
    <>
      <JsonLd id="store-jsonld" data={jsonLd} />
      <StoreHomePageView />
    </>
  );
}
