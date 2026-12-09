import { SITE_DESCRIPTION, SITE_NAME } from "lib/seo/site";

export default function manifest() {
  return {
    name: `${SITE_NAME} Store`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#07131C",
    theme_color: "#07131C",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
