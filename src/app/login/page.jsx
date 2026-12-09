import { LoginPageView } from "pages-sections/sessions/page-view";
export const metadata = {
  title: "Login",
  description: "Sign in to your Peaks Sports account.",
  robots: {
    index: false,
    follow: false,
  },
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
