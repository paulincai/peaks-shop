
// LOCAL CUSTOM COMPONENT
import CategoryForm from "../category-form";
import PageWrapper from "../../page-wrapper";
export default function CreateCategoryPageView({
  categories
}) {
  return <PageWrapper title="Create Category">
      <CategoryForm categories={categories} />
    </PageWrapper>;
}