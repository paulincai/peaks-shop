// FASHION STORE NAVIGATION
const navbarNavigation = [
  {
    title: "Home",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "Fashion Store",
        url: "/",
      },
      {
        title: "Sale",
        url: "/sales-1",
      },
      {
        title: "Shops",
        url: "/shops",
      },
    ],
  },
  {
    title: "Shop",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "All Products",
        url: "/products/search?category=clothes",
      },
      {
        title: "Search",
        url: "/products/search",
      },
      {
        title: "Cart",
        url: "/cart",
      },
      {
        title: "Checkout",
        url: "/checkout",
      },
    ],
  },
  {
    title: "Collections",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "Men",
        url: "/products/search?category=clothes",
      },
      {
        title: "Women",
        url: "/products/search?category=t-clothes",
      },
      {
        title: "Accessories",
        url: "/products/search?category=clothes",
      },
      {
        title: "Shoes",
        url: "/products/search?category=clothes",
      },
    ],
  },
  {
    title: "Account",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "Orders",
        url: "/orders",
      },
      {
        title: "Profile",
        url: "/profile",
      },
      {
        title: "Address",
        url: "/address",
      },
      {
        title: "Wishlist",
        url: "/wish-list",
      },
      {
        title: "Login",
        url: "/login",
      },
    ],
  },
  {
    title: "Support",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "Support Tickets",
        url: "/support-tickets",
      },
      {
        title: "Order Confirmation",
        url: "/order-confirmation",
      },
    ],
  },
  {
    title: "Admin",
    megaMenu: false,
    megaMenuWithSub: false,
    child: [
      {
        title: "Platform Admin",
        url: "/admin/dashboard",
      },
      {
        title: "Shop Owner",
        url: "/vendor/dashboard",
      },
      {
        title: "Products",
        url: "/admin/products",
      },
      {
        title: "Orders",
        url: "/admin/orders",
      },
      {
        title: "Customers",
        url: "/admin/customers",
      },
      {
        title: "Sellers",
        url: "/admin/sellers",
      },
      {
        title: "Payouts",
        url: "/admin/payouts",
      },
    ],
  },
];
export default navbarNavigation;
