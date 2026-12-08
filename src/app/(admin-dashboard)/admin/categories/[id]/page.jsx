import { notFound } from "next/navigation";

import { getCategory, listCategories } from "lib/categories";
import { EditCategoryPageView } from "pages-sections/vendor-dashboard/categories/page-view";

export const metadata = {
  title: "Edit Category - Bazaar Next.js E-commerce Template",
  description: `Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store`,
  authors: [{
    name: "UI-LIB",
    url: "https://ui-lib.com"
  }],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"]
};
export default async function EditCategory({ params }) {
  const { id } = await params;

  const category = await getCategory(id);

  if (!category) notFound();

  const categories = await listCategories();

  return <EditCategoryPageView category={category} categories={categories} />;
}
