import CustomerDashboardLayout from "./layout";

// Chrome for the embedded customer dashboard. Every /embed dashboard route
// (profile, orders, address, payment methods, support tickets, wish list) shares
// this single wrapper so the embedded layout lives in one place.
export default function EmbedDashboardLayout({
  children
}) {
  return <CustomerDashboardLayout embedded>{children}</CustomerDashboardLayout>;
}
