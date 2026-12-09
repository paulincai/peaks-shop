import { NotFoundPageView } from "pages-sections/not-found";
export const metadata = {
  title: "Page not found",
  description:
    "The page you were looking for is not on the Peaks Sports store.",
  robots: {
    index: false,
    follow: false,
  },
};
export default function NotFound() {
  return <NotFoundPageView />;
}
