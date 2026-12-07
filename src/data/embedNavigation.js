import navbarNavigation from "./navbarNavigation";

// Navigation for the embeddable shop. The embedded experience only
// exposes the account (user) and support areas; product browsing stays
// limited to the Flash Sale and product views.
const EMBED_MENU_TITLES = ["Account", "Support"];

const EMBED_HIDDEN_MENU_TITLES = ["Order Confirmation"];

const embedNavigation = navbarNavigation
  .filter(item => EMBED_MENU_TITLES.includes(item.title))
  .map(item => ({
    ...item,
    child: (item.child ?? []).filter(
      child => !EMBED_HIDDEN_MENU_TITLES.includes(child.title)
    ),
  }));

export default embedNavigation;
