import { notFound } from "next/navigation";
import { ProfilePageView } from "pages-sections/customer-dashboard/profile/page-view";

// API FUNCTIONS
import api from "utils/__api__/users";
export async function generateMetadata() {
  const user = await api.getUser();
  if (!user) notFound();
  const name = user.name || "My Profile";
  return {
    title: name + " - Peaks",
    description: "Manage your Peaks account profile.",
    keywords: ["account", "profile", "e-commerce"]
  };
}
export default async function Profile() {
  const user = await api.getUser();
  if (!user) notFound();
  return <ProfilePageView user={user} />;
}