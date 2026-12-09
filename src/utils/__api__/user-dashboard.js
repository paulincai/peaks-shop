import { cache } from "react";

import { getAddressList } from "utils/__api__/address";
import { getOrders } from "utils/__api__/orders";
import { getTicketList } from "utils/__api__/ticket";

// Sidebar entries. Badges are no longer hardcoded template counts: `getNavigation`
// fills each item's `count` from the signed-in shopper's real data (0 on an empty
// account), and a 0 hides the badge in NavItem.
const MENUS = [{
  title: "DASHBOARD",
  list: [{
    icon: "ShoppingBagOutlined",
    href: "/orders",
    title: "Orders"
  }, {
    icon: "FavoriteBorder",
    href: "/wish-list",
    title: "Wishlist"
  }, {
    icon: "SupportAgent",
    href: "/support-tickets",
    title: "Support Tickets"
  }]
}, {
  title: "ACCOUNT SETTINGS",
  list: [{
    icon: "PersonOutlined",
    href: "/profile",
    title: "Profile Info"
  }, {
    icon: "PlaceOutlined",
    href: "/address",
    title: "Addresses"
  }, {
    icon: "CreditCard",
    href: "/payment-methods",
    title: "Payment Methods"
  }]
}, {
  title: "SELLING",
  list: [{
    icon: "Storefront",
    href: "/shops/create",
    title: "Open a Shop"
  }]
}];

export const getNavigation = cache(async () => {
  // A failed count query must not take down the whole dashboard chrome, so fall
  // back to zero badges if the reads fail.
  let counts = { orders: 0, addresses: 0, tickets: 0 };

  try {
    const [orders, addresses, tickets] = await Promise.all([
      getOrders(1),
      getAddressList(1),
      getTicketList(1)
    ]);

    counts = {
      orders: orders.totalOrders,
      addresses: addresses.totalAddresses,
      tickets: tickets.totalTickets
    };
  } catch (error) {
    console.error("[user-dashboard] Failed to load navigation counts:", error);
  }

  // Wishlist and payment methods have no persistence backend yet, so they always
  // resolve to 0 rather than the template's demo counts.
  const countByHref = {
    "/orders": counts.orders,
    "/address": counts.addresses,
    "/support-tickets": counts.tickets,
    "/wish-list": 0,
    "/payment-methods": 0
  };

  return MENUS.map((group) => ({
    ...group,
    list: group.list.map((item) => ({
      ...item,
      count: countByHref[item.href] || 0
    }))
  }));
});
