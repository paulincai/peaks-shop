import { SITE_URL, absoluteUrl, productPath } from "lib/seo/site";
import { listStorefrontSitemapProducts } from "lib/products";

// Read the catalogue at request time so a newly published product appears in the
// sitemap without a redeploy and the build never depends on the database.
export const dynamic = "force-dynamic";

export default async function sitemap() {
  const products = await listStorefrontSitemapProducts().catch(() => []);

  const now = new Date();
  const latestProductUpdate = products.reduce((latest, product) => {
    if (!product?.updatedAt) return latest;

    const updated = new Date(product.updatedAt);
    return updated > latest ? updated : latest;
  }, new Date(0));

  return [
    {
      url: `${SITE_URL}/`,
      lastModified:
        latestProductUpdate > new Date(0) ? latestProductUpdate : now,
      images: [absoluteUrl("/hero-merc-marketing.png")],
      changeFrequency: "daily",
      priority: 1,
    },
    ...products
      .filter((product) => product?.slug)
      .map((product) => ({
        url: `${SITE_URL}${productPath(product.slug)}`,
        lastModified: product.updatedAt ? new Date(product.updatedAt) : now,
        images: (product.images || []).map(absoluteUrl),
        changeFrequency: "weekly",
        priority: 0.8,
      })),
  ];
}
