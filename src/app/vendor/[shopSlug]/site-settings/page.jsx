import { SiteSettingsPageView } from "pages-sections/vendor-dashboard/site-settings/page-view";
import { getStoreSettings } from "lib/store-settings";

export const metadata = {
  title: "Site Settings - Bazaar Next.js E-commerce Template",
  description: `Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store`,
  authors: [
    {
      name: "UI-LIB",
      url: "https://ui-lib.com",
    },
  ],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"],
};
export default async function SiteSettings() {
  const settings = await getStoreSettings();

  return <SiteSettingsPageView settings={settings} />;
}
