import duotone from "icons/duotone";
import { LOGOUT_PATH } from "lib/auth/paths";

export const adminNavigation = [
  { type: "label", label: "Platform Admin" },
  {
    name: "Dashboard",
    icon: duotone.Dashboard,
    path: "/admin/dashboard",
  },
  {
    name: "Products",
    icon: duotone.Products,
    children: [
      { name: "Product List", path: "/admin/products" },
      { name: "Create Product", path: "/admin/products/create" },
      { name: "Product Reviews", path: "/admin/products/reviews" },
    ],
  },
  {
    name: "Categories",
    icon: duotone.Accounts,
    children: [
      { name: "Category List", path: "/admin/categories" },
      { name: "Create Category", path: "/admin/categories/create" },
    ],
  },
  {
    name: "Brands",
    icon: duotone.Apps,
    children: [
      { name: "Brand List", path: "/admin/brands" },
      { name: "Create Brand", path: "/admin/brands/create" },
    ],
  },
  {
    name: "Orders",
    icon: duotone.Order,
    children: [
      { name: "Order List", path: "/admin/orders" },
      {
        name: "Order Details",
        path: "/admin/orders/f0ba538b-c8f3-45ce-b6c1-209cf07ba5f8",
      },
    ],
  },
  {
    name: "Customers",
    icon: duotone.Customers,
    path: "/admin/customers",
  },
  {
    name: "Refunds",
    icon: duotone.Refund,
    children: [
      { name: "Refund Request", path: "/admin/refund-request" },
      { name: "Refund Settings", path: "/admin/refund-setting" },
    ],
  },
  {
    name: "Sellers",
    icon: duotone.Seller,
    children: [
      { name: "Seller List", path: "/admin/sellers" },
      { name: "Seller Package", path: "/admin/seller-package" },
      { name: "Package Payments", path: "/admin/package-payments" },
      { name: "Earning History", path: "/admin/earning-history" },
      { name: "Payouts", path: "/admin/payouts" },
      { name: "Payout Request", path: "/admin/payout-requests" },
    ],
  },
  { type: "label", label: "Account" },
  {
    name: "Visit Store",
    icon: duotone.SiteSetting,
    path: "/",
  },
  {
    name: "Logout",
    icon: duotone.Session,
    path: LOGOUT_PATH,
  },
];

export function getVendorNavigation(shopSlug) {
  const base = shopSlug ? `/vendor/${shopSlug}` : "/vendor";

  return [
    { type: "label", label: "Shop Owner" },
    {
      name: "Point of Sale",
      icon: duotone.DataTable,
      path: `${base}/pos`,
    },
    {
      name: "Dashboard",
      icon: duotone.Dashboard,
      path: `${base}/dashboard`,
    },
    {
      name: "Products",
      icon: duotone.Products,
      children: [
        { name: "Product List", path: `${base}/products` },
        { name: "Create Product", path: `${base}/products/create` },
      ],
    },
    {
      name: "Sales",
      icon: duotone.Order,
      path: `${base}/sales`,
    },
    {
      name: "Categories",
      icon: duotone.Accounts,
      children: [
        { name: "Category List", path: `${base}/categories` },
        { name: "Create Category", path: `${base}/categories/create` },
      ],
    },
    {
      name: "Earnings",
      icon: duotone.ProjectChart,
      children: [
        { name: "Earning History", path: `${base}/earning-history` },
        { name: "Payouts", path: `${base}/payouts` },
        { name: "Payout Request", path: `${base}/payout-requests` },
        { name: "Payout Settings", path: `${base}/payout-settings` },
      ],
    },
    {
      name: "Refund Request",
      icon: duotone.Refund,
      path: `${base}/refund-request`,
    },
    {
      name: "Reviews",
      icon: duotone.Review,
      path: `${base}/reviews`,
    },
    {
      name: "Reports",
      icon: duotone.ProjectChart,
      path: `${base}/reports`,
    },
    {
      name: "Shop Setting",
      icon: duotone.SiteSetting,
      path: `${base}/shop-settings`,
    },
    {
      name: "API Keys",
      icon: duotone.Settings,
      path: `${base}/api-keys`,
    },
    {
      name: "Support Tickets",
      icon: duotone.ElementHub,
      path: `${base}/support-tickets`,
    },
    {
      name: "Account Settings",
      icon: duotone.AccountSetting,
      path: `${base}/account-settings`,
    },
    {
      name: "Site Settings",
      icon: duotone.SiteSetting,
      path: `${base}/site-settings`,
    },
    { type: "label", label: "Account" },
    {
      name: "Visit Store",
      icon: duotone.SiteSetting,
      path: "/",
    },
    {
      name: "Create Shop",
      icon: duotone.Seller,
      path: "/shops/create",
    },
    {
      name: "Logout",
      icon: duotone.Session,
      path: LOGOUT_PATH,
    },
  ];
}
