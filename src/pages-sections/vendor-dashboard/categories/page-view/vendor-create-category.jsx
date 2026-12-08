// LOCAL CUSTOM COMPONENT
import CategoryForm from "../category-form";
import PageWrapper from "../../page-wrapper";

export default function VendorCreateCategoryPageView({
  shopSlug,
  categories
}) {
  return <PageWrapper title="Create Category">
      <CategoryForm
        shopSlug={shopSlug}
        apiBase="/api/categories"
        listPath={`/vendor/${shopSlug}/categories`}
        categories={categories}
      />
    </PageWrapper>;
}
