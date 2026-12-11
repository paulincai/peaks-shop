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
        url: "/products/search",
      },
      {
        title: "Shop all",
        url: "/products/search",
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
        url: "/products/search",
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
        url: "/products/search",
      },
      {
        title: "Women",
        url: "/products/search",
      },
      {
        title: "Accessories",
        url: "/products/search",
      },
      {
        title: "Shoes",
        url: "/products/search",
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
];
export default navbarNavigation;
