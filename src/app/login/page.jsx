import { LoginPageView } from "pages-sections/sessions/page-view";
export const metadata = {
  title: "Login - Bazaar Next.js E-commerce Template",
  description:
    "Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store",
  authors: [
    {
      name: "UI-LIB",
      url: "https://ui-lib.com",
    },
  ],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"],
};
export default async function Login({ searchParams }) {
  const params = await searchParams;
  const next = typeof params?.next === "string" ? params.next : "/";
  const error = typeof params?.error === "string" ? params.error : null;
  const errorDescription =
    process.env.NODE_ENV !== "production" &&
    typeof params?.error_description === "string"
      ? params.error_description
      : null;
  return (
    <LoginPageView
      next={next}
      error={error}
      errorDescription={errorDescription}
    />
  );
}
