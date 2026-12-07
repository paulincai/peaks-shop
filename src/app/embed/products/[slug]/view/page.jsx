import { redirect } from "next/navigation";

// The quick view opens the full product view inside the embedded shop.
export default async function EmbedProductQuickView({
  params
}) {
  const {
    slug
  } = await params;
  redirect(`/embed/products/${slug}`);
}
