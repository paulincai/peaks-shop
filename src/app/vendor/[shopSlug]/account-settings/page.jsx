import { notFound } from "next/navigation";
import { AccountSettingsPageView } from "pages-sections/vendor-dashboard/account-settings/page-view";

// API FUNCTIONS
import api from "utils/__api__/users";
export const metadata = {
  title: "Account Settings - Next.js E-commerce Template",
  description: `Bazaar is a React Next.js E-commerce template. Build SEO friendly Online store, delivery app and Multi vendor store`,
  authors: [{
    name: "UI-LIB",
    url: "https://ui-lib.com"
  }],
  keywords: ["e-commerce", "e-commerce template", "next.js", "react"]
};
export default async function AccountSettings() {
  const user = await api.getUser();
  if (!user) notFound();
  return <AccountSettingsPageView user={user} />;
}