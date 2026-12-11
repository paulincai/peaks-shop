import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import { ProductDetailsPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import { getCurrentUser } from "lib/auth/server";
import {
  getProductReviewSummary,
  getReviewViewerState,
  listProductReviews,
} from "lib/product-reviews";
import { getStorefrontProduct, getStorefrontProductPage } from "lib/products";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);

  if (!product) notFound();

  return {
    title: product.name,
    description: "View product details.",
  };
}

export default async function EmbedProductDetails({ params }) {
  const { slug } = await params;
  const data = await getStorefrontProductPage(slug);

  if (!data) notFound();

  const product = data.product;
  const user = await getCurrentUser().catch(() => null);
  const [reviewSummary, reviews, reviewViewer] = await Promise.all([
    getProductReviewSummary(product.id),
    listProductReviews(product.id),
    getReviewViewerState({ productId: product.id, user }),
  ]);

  return (
    <ProductDetailsPageView
      product={product}
      relatedProducts={data.relatedProducts}
      frequentlyBought={[]}
      reviewSummary={reviewSummary}
      reviews={reviews}
      reviewViewer={reviewViewer}
      embedded
    />
  );
}
