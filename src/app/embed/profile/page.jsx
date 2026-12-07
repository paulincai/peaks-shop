import { notFound } from "next/navigation";
import { ProfilePageView } from "pages-sections/customer-dashboard/profile/page-view";

// API FUNCTIONS
import api from "utils/__api__/users";

export async function generateMetadata() {
  const user = await api.getUser();
  if (!user) notFound();
  return {
    title: user.name || "My Profile"
  };
}

export default async function Profile() {
  const user = await api.getUser();
  if (!user) notFound();
  return <ProfilePageView user={user} />;
}
