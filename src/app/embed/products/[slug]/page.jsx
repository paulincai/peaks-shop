import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import { ProductDetailsPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import api from "utils/__api__/products";
import { getFrequentlyBought, getRelatedProducts } from "utils/__api__/related-products";

export async function generateMetadata({
  params
}) {
  const {
    slug
  } = await params;
  const product = await api.getProduct(slug);
  if (!product) notFound();
  return {
    title: product.title,
    description: "View product details."
  };
}

export default async function EmbedProductDetails({
  params
}) {
  const {
    slug
  } = await params;
  const [product, relatedProducts, frequentlyBought] = await Promise.all([api.getProduct(slug), getRelatedProducts(), getFrequentlyBought()]);
  if (!product) notFound();
  return <ProductDetailsPageView product={product} relatedProducts={relatedProducts} frequentlyBought={frequentlyBought} embedded />;
}
