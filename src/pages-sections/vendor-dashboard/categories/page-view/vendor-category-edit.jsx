// LOCAL CUSTOM COMPONENT
import CategoryForm from "../category-form";
import PageWrapper from "../../page-wrapper";

export default function VendorEditCategoryPageView({
  shopSlug,
  category,
  categories
}) {
  return <PageWrapper title="Edit Category">
      <CategoryForm
        category={category}
        shopSlug={shopSlug}
        apiBase="/api/categories"
        listPath={`/vendor/${shopSlug}/categories`}
        categories={categories}
      />
    </PageWrapper>;
}
