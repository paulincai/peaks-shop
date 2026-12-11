// schema.org JSON-LD builders for the Peaks Sports storefront.
//
// Kept pure (no I/O) so the same builders can be reused by page metadata, the
// storefront home, product pages and future routes. Every node is combined into
// a single @graph per page so crawlers see one structured-data document rather
// than a pile of unrelated blocks.

import { isProductAvailable } from "lib/products/availability";

import {
  CONTACT_EMAIL,
  CURRENCY,
  LANGUAGE,
  MAIN_SITE_URL,
  SITE_DESCRIPTION,
  SITE_LOGO_URL,
  SITE_NAME,
  SITE_URL,
  SOCIAL_PROFILES,
  STORE_NAME,
  absoluteUrl,
  productUrl,
} from "./site";

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const STORE_ID = `${SITE_URL}/#store`;
export const CATALOG_ID = `${SITE_URL}/#catalog`;

function absoluteImage(value) {
  if (!value || typeof value !== "string") return null;
  return absoluteUrl(value);
}

export function cleanHeader(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function humanCategory(value) {
  const text = String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "Apparel";

  return text.replace(/\b[a-z]/g, (character) => character.toUpperCase());
}

function shippingDetails(settings) {
  if (!settings) return undefined;

  const localDays = Math.max(0, Number(settings.localDeliveryDays) || 0);
  const nationalDays = Math.max(0, Number(settings.nationalDeliveryDays) || 0);
  const shippingCharge = Math.max(0, Number(settings.shippingCharge) || 0);

  const rate = {
    "@type": "MonetaryAmount",
    value: shippingCharge,
    currency: CURRENCY,
  };

  const transit = (days) => ({
    "@type": "ShippingDeliveryTime",
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: days,
      maxValue: days,
      unitCode: "DAY",
    },
  });

  return [
    {
      "@type": "OfferShippingDetails",
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "AE",
        addressRegion: "Dubai",
      },
      shippingRate: rate,
      deliveryTime: transit(localDays),
    },
    {
      "@type": "OfferShippingDetails",
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "AE",
      },
      shippingRate: rate,
      deliveryTime: transit(nationalDays),
    },
  ];
}

export function buildOrganizationNode() {
  return {
    "@type": ["Organization", "SportsOrganization"],
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: SITE_LOGO_URL,
    description: SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    sameAs: [...SOCIAL_PROFILES, MAIN_SITE_URL],
    sport: "Trail running",
    address: {
      "@type": "PostalAddress",
      addressCountry: "AE",
      addressRegion: "Ras Al Khaimah",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      areaServed: "AE",
      availableLanguage: ["English", "Arabic"],
    },
  };
}

export function buildWebsiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: STORE_NAME,
    alternateName: SITE_NAME,
    url: `${SITE_URL}/`,
    description: SITE_DESCRIPTION,
    publisher: { "@id": ORGANIZATION_ID },
    inLanguage: LANGUAGE,
  };
}

export function buildStoreNode(shop) {
  const phone = cleanHeader(shop?.phone);
  const address = cleanHeader(shop?.address);
  const image =
    absoluteImage(shop?.coverPicture) ||
    absoluteImage(shop?.profilePicture) ||
    SITE_LOGO_URL;

  return {
    "@type": ["Store", "SportingGoodsStore"],
    "@id": STORE_ID,
    name: cleanHeader(shop?.name) || STORE_NAME,
    url: `${SITE_URL}/`,
    image,
    logo: SITE_LOGO_URL,
    description: cleanHeader(shop?.description) || SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    ...(phone ? { telephone: phone } : {}),
    ...(address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: address,
            addressCountry: "AE",
          },
        }
      : {}),
    parentOrganization: { "@id": ORGANIZATION_ID },
    sameAs: [...SOCIAL_PROFILES, MAIN_SITE_URL],
    currenciesAccepted: CURRENCY,
    paymentAccepted: "Credit Card, Stripe",
    areaServed: {
      "@type": "Country",
      name: "United Arab Emirates",
    },
  };
}

export function buildProductNode(
  product,
  { url, shop, settings, reviewSummary, reviews } = {},
) {
  if (!product?.name) return null;

  const pageUrl = url || productUrl(product.slug);
  const price = Number(product.price) || 0;
  const inStock = isProductAvailable(product);

  const images = (product.images || []).map(absoluteImage).filter(Boolean);

  const additionalProperty = [];

  if (product.color) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "Color",
      value: product.color,
    });
  }

  const sizes = (product.sizes || [])
    .filter((entry) => entry && entry.size)
    .map((entry) => entry.size);

  if (sizes.length) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "Available sizes",
      value: sizes.join(", "),
    });
  }

  const shipping = shippingDetails(settings);

  const reviewCount = Number(reviewSummary?.count) || 0;
  const reviewAverage = Number(reviewSummary?.average) || 0;
  const visibleReviews = Array.isArray(reviews) ? reviews.slice(0, 10) : [];

  return {
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    name: product.name,
    description:
      cleanHeader(product.description) ||
      `${product.name} from the official Peaks Sports store.`,
    image: images.length ? images : [SITE_LOGO_URL],
    sku: product.id || product.slug,
    url: pageUrl,
    brand: {
      "@type": "Brand",
      name: cleanHeader(product.brand) || cleanHeader(shop?.name) || SITE_NAME,
    },
    category: humanCategory(product.categories?.[0]),
    ...(product.color ? { color: product.color } : {}),
    ...(additionalProperty.length ? { additionalProperty } : {}),
    ...(reviewCount > 0 && reviewAverage > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(reviewAverage.toFixed(2)),
            reviewCount: Math.trunc(reviewCount),
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(visibleReviews.length > 0
      ? {
          review: visibleReviews.map((review) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: review.customerName || "Verified customer",
            },
            ...(review.createdAt ? { datePublished: review.createdAt } : {}),
            ...(review.title ? { name: review.title } : {}),
            reviewBody: review.comment,
            reviewRating: {
              "@type": "Rating",
              ratingValue: Number(review.rating),
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
    offers: {
      "@type": "Offer",
      "@id": `${pageUrl}#offer`,
      url: pageUrl,
      priceCurrency: CURRENCY,
      price: price,
      priceSpecification: {
        "@type": "PriceSpecification",
        price: price,
        priceCurrency: CURRENCY,
        valueAddedTaxIncluded: true,
      },
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      eligibleRegion: {
        "@type": "Country",
        name: "United Arab Emirates",
      },
      seller: {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: cleanHeader(shop?.name) || SITE_NAME,
        url: `${SITE_URL}/`,
      },
      ...(shipping ? { shippingDetails: shipping } : {}),
    },
  };
}

export function buildItemListNode({ id, name, items } = {}) {
  const list = (items || []).filter((item) => item && item.url);

  if (!list.length) return null;

  return {
    "@type": "ItemList",
    ...(id ? { "@id": id } : {}),
    ...(name ? { name } : {}),
    itemListOrder: "https://schema.org/ItemListUnordered",
    numberOfItems: list.length,
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.url),
      ...(item.image ? { image: absoluteUrl(item.image) } : {}),
    })),
  };
}

export function buildCollectionPageNode({
  id,
  name,
  description,
  url,
  itemListId,
} = {}) {
  const pageUrl = url || `${SITE_URL}/`;

  return {
    "@type": "CollectionPage",
    "@id": id || `${pageUrl}#webpage`,
    url: pageUrl,
    name: name || STORE_NAME,
    description: description || SITE_DESCRIPTION,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": STORE_ID },
    inLanguage: LANGUAGE,
    ...(itemListId ? { mainEntity: { "@id": itemListId } } : {}),
  };
}

export function buildItemPageNode({
  url,
  name,
  description,
  productId,
  breadcrumbId,
  image,
} = {}) {
  const pageUrl = url || SITE_URL;

  return {
    "@type": "ItemPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name,
    description,
    isPartOf: { "@id": WEBSITE_ID },
    about: productId ? { "@id": productId } : undefined,
    breadcrumb: breadcrumbId ? { "@id": breadcrumbId } : undefined,
    primaryImageOfPage: image
      ? { "@type": "ImageObject", url: image }
      : undefined,
    inLanguage: LANGUAGE,
  };
}

export function buildBreadcrumbNode(items, { id } = {}) {
  const list = (items || []).filter((item) => item && item.name && item.url);

  if (!list.length) return null;

  return {
    "@type": "BreadcrumbList",
    ...(id ? { "@id": id } : {}),
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

const stripContext = (node) => {
  if (
    node &&
    typeof node === "object" &&
    !Array.isArray(node) &&
    node["@context"]
  ) {
    const copy = { ...node };
    delete copy["@context"];
    return copy;
  }

  return node;
};

export function buildGraph(nodes) {
  const graph = (nodes || []).filter(Boolean).map(stripContext);

  if (!graph.length) return null;

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
