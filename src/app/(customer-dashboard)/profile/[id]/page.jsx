import { notFound } from "next/navigation";
import { ProfileEditPageView } from "pages-sections/customer-dashboard/profile/page-view";

// API FUNCTIONS
import api from "utils/__api__/users";
export async function generateMetadata() {
  const user = await api.getUser();
  if (!user) notFound();
  const name = user.name || "My Profile";
  return {
    title: "Edit " + name + " - Peaks",
    description: "Update your Peaks account profile.",
    keywords: ["account", "profile", "e-commerce"]
  };
}
export default async function ProfileEdit() {
  const user = await api.getUser();
  if (!user) notFound();
  return <ProfileEditPageView user={user} />;
}