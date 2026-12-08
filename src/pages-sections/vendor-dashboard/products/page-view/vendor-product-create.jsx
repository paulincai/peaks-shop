"use client";

// LOCAL CUSTOM COMPONENT
import VendorProductForm from "../vendor-product-form";
import PageWrapper from "../../page-wrapper";

export default function VendorProductCreatePageView({ shopSlug, categories }) {
  return (
    <PageWrapper title="Add New Product">
      <VendorProductForm shopSlug={shopSlug} categories={categories} />
    </PageWrapper>
  );
}
