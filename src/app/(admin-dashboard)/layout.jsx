import VendorDashboardLayout from "components/layouts/vendor-dashboard";
import { getCurrentUser } from "lib/auth/server";

export default async function Layout({ children }) {
  const user = await getCurrentUser();

  return <VendorDashboardLayout user={user}>{children}</VendorDashboardLayout>;
}
