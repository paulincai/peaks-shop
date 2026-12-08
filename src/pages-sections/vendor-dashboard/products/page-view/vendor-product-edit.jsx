"use client";

// LOCAL CUSTOM COMPONENT
import VendorProductForm from "../vendor-product-form";
import PageWrapper from "../../page-wrapper";

export default function VendorProductEditPageView({
  shopSlug,
  product,
  categories,
}) {
  return (
    <PageWrapper title="Edit Product">
      <VendorProductForm
        shopSlug={shopSlug}
        product={product}
        categories={categories}
      />
    </PageWrapper>
  );
}
