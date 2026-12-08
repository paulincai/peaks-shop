import { notFound } from "next/navigation";

import VendorDashboardLayout from "components/layouts/vendor-dashboard";
import { USER_TYPES } from "lib/auth/roles";
import { getCurrentUser } from "lib/auth/server";

// The proxy only sees the signed cookie, which can lag a role change. This
// layout is the authoritative, database-backed admin gate.
export default async function Layout({ children }) {
  const user = await getCurrentUser();

  if (!user || user.userType !== USER_TYPES.PLATFORM_ADMIN) notFound();

  return <VendorDashboardLayout user={user}>{children}</VendorDashboardLayout>;
}
