import { LoginPageView } from "pages-sections/sessions/page-view";

export const metadata = {
  title: "Login"
};

export default async function EmbedLogin({
  searchParams
}) {
  const params = await searchParams;
  const next = typeof params?.next === "string" ? params.next : "/embed";
  const error = typeof params?.error === "string" ? params.error : null;
  const errorDescription = process.env.NODE_ENV !== "production" && typeof params?.error_description === "string" ? params.error_description : null;
  return <LoginPageView next={next} error={error} errorDescription={errorDescription} />;
}
