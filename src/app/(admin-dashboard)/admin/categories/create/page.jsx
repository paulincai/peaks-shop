import { CreateCategoryPageView } from "pages-sections/vendor-dashboard/categories/page-view";
import { listCategories } from "lib/categories";
export const metadata = {
  title: "Create Category - Bazaar Next.js E-commerce Template",
  description: `Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store`,
  authors: [{
    name: "UI-LIB",
    url: "https://ui-lib.com"
  }],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"]
};
export default async function CreateCategory() {
  const categories = await listCategories();
  return <CreateCategoryPageView categories={categories} />;
}