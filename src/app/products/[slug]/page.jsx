import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import JsonLd from "components/seo/json-ld";
import ProductViewTracker from "components/analytics/product-view-tracker";
import { ProductDetailsPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import { getCurrentUser } from "lib/auth/server";
import {
  getProductReviewSummary,
  getReviewViewerState,
  listProductReviews,
} from "lib/product-reviews";
import { getStorefrontProductPage } from "lib/products";
import { getStoreSettings } from "lib/store-settings";
import {
  LOCALE,
  OG_HEIGHT,
  OG_WIDTH,
  SITE_NAME,
  absoluteUrl,
  ogImageUrl,
  productPath,
  productUrl,
} from "lib/seo/site";
import {
  buildBreadcrumbNode,
  buildGraph,
  buildItemPageNode,
  buildProductNode,
  cleanHeader,
} from "lib/seo/structured-data";

function shareDescription(product) {
  const base = cleanHeader(product?.description);
  const name = product?.name || "this piece";
  const suffix = `Shop ${name} from the official Peaks Sports store — trail-ready apparel and gear made for the everyday.`;
  const combined = base ? `${base} ${suffix}` : suffix;

  if (combined.length <= 160) return combined;
  const cut = combined.slice(0, 157);
  const boundary = cut.lastIndexOf(" ");
  return `${(boundary > 90 ? cut.slice(0, boundary) : cut).trimEnd()}…`;
}

function shareTitle(product) {
  return product?.name || "Peaks Sports product";
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getStorefrontProductPage(slug);

  if (!data) {
    return {
      title: "Product not found",
      robots: { index: false, follow: false },
    };
  }

  const product = data.product;
  const title = shareTitle(product);
  const description = shareDescription(product);
  const image = {
    url: ogImageUrl({
      type: "product",
      slug,
      version: product.updatedAt || product.id || slug,
    }),
    width: OG_WIDTH,
    height: OG_HEIGHT,
    alt: `${title} — ${SITE_NAME} Store`,
  };

  const keywords = Array.from(
    new Set(
      [
        ...(product.categories || []),
        ...(product.tags || []),
        product.color,
        title,
        "Peaks Sports",
        "trail running apparel",
        "UAE sportswear",
      ]
        .filter(Boolean)
        .map((value) => String(value).replace(/[-_]+/g, " ").trim()),
    ),
  );

  return {
    title,
    description,
    keywords,
    alternates: { canonical: productPath(slug) },
    openGraph: {
      type: "website",
      locale: LOCALE,
      url: productUrl(slug),
      siteName: `${SITE_NAME} Store`,
      title: `${title} — ${SITE_NAME} Store`,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${SITE_NAME} Store`,
      description,
      images: [image],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function ProductDetails({ params }) {
  const { slug } = await params;
  const data = await getStorefrontProductPage(slug);

  if (!data) notFound();

  const product = data.product;
  const user = await getCurrentUser().catch(() => null);
  const [settings, reviewSummary, reviews, reviewViewer] = await Promise.all([
    getStoreSettings(),
    getProductReviewSummary(product.id),
    listProductReviews(product.id),
    getReviewViewerState({ productId: product.id, user }),
  ]);
  const pageUrl = productUrl(slug);
  const productId = `${pageUrl}#product`;
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const description = shareDescription(product);
  const image = product.thumbnail ? absoluteUrl(product.thumbnail) : undefined;

  const jsonLd = buildGraph([
    buildItemPageNode({
      url: pageUrl,
      name: `${product.title} — ${SITE_NAME} Store`,
      description,
      productId,
      breadcrumbId,
      image,
    }),
    buildProductNode(product, {
      url: pageUrl,
      shop: product.shop,
      settings,
      reviewSummary,
      reviews,
    }),
    buildBreadcrumbNode(
      [
        { name: "Home", url: "/" },
        { name: product.title, url: productPath(slug) },
      ],
      { id: breadcrumbId },
    ),
  ]);

  return (
    <>
      <JsonLd id="product-jsonld" data={jsonLd} />
      <ProductViewTracker product={product} />
      <ProductDetailsPageView
        product={product}
        relatedProducts={data.relatedProducts}
        frequentlyBought={[]}
        reviewSummary={reviewSummary}
        reviews={reviews}
        reviewViewer={reviewViewer}
      />
    </>
  );
}
