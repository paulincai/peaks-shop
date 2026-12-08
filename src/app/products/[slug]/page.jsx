import { notFound } from "next/navigation";

// PAGE VIEW COMPONENT
import { ProductDetailsPageView } from "pages-sections/product-details/page-view";

// API FUNCTIONS
import { getStorefrontProduct, getStorefrontProductPage } from "lib/products";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);

  if (!product) notFound();

  return {
    title: product.name,
    description: product.description || "View product details.",
  };
}

export default async function ProductDetails({ params }) {
  const { slug } = await params;
  const data = await getStorefrontProductPage(slug);

  if (!data) notFound();

  return (
    <ProductDetailsPageView
      product={data.product}
      relatedProducts={data.relatedProducts}
      frequentlyBought={[]}
    />
  );
}
