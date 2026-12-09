import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import ProductQuickView from "./quick-view";

// API FUNCTIONS
import { getStorefrontProduct } from "lib/products";
import { toStorefrontProduct } from "lib/products/fields";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);

  if (!product) notFound();

  return {
    title: product.name,
    description: "Quick product view.",
  };
}

export default async function QuickViewPage({ params }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);

  if (!product) notFound();

  return <ProductQuickView product={toStorefrontProduct(product)} />;
}
