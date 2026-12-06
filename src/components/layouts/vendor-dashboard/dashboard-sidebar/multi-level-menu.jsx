import Link from "next/link";
import { usePathname } from "next/navigation";

// GLOBAL CUSTOM COMPONENT
import OverlayScrollbar from "components/overlay-scrollbar";

// LOCAL CUSTOM COMPONENT
import SidebarAccordion from "./sidebar-accordion";

// LOCAL CUSTOM HOOKS
import { useLayout } from "../dashboard-layout-context";

import { adminNavigation, getVendorNavigation } from "../dashboard-navigation";

// STYLED COMPONENTS
import {
  ListLabel,
  BadgeValue,
  StyledText,
  BulletIcon,
  ExternalLink,
  NavItemButton,
  ListIconWrapper,
} from "./styles";
export default function MultiLevelMenu() {
  const pathname = usePathname();
  const { COMPACT, TOP_HEADER_AREA, shop, handleCloseMobileSidebar } =
    useLayout();

  // HANDLE ACTIVE CURRENT PAGE
  const activeRoute = (path) =>
    pathname === path || pathname.startsWith(`${path}/`) ? 1 : 0;

  // The vendor chrome is rendered by the per-shop layout, which resolves the
  // shop server-side and passes it through the layout context. Fall back to the
  // slug in the URL so navigation links stay scoped even before that resolves.
  const shopSlug =
    shop?.slug || pathname.match(/^\/vendor\/([^/]+)/)?.[1] || null;
  const isVendorArea = pathname === "/vendor" || pathname.startsWith("/vendor/");
  const navigation = isVendorArea
    ? getVendorNavigation(shopSlug)
    : adminNavigation;
  const renderLevels = (data) => {
    return data.map((item, index) => {
      if (item.type === "label") {
        return (
          <ListLabel key={index} compact={COMPACT}>
            {item.label}
          </ListLabel>
        );
      }
      if (item.children) {
        return (
          <SidebarAccordion key={index} item={item}>
            {renderLevels(item.children)}
          </SidebarAccordion>
        );
      }
      if (item.type === "extLink") {
        return (
          <ExternalLink
            key={index}
            href={item.path}
            rel="noopener noreferrer"
            target="_blank"
          >
            <NavItemButton key={item.name} name="child" active={0}>
              {item.icon ? (
                <ListIconWrapper>
                  <item.icon />
                </ListIconWrapper>
              ) : (
                <span className="item-icon icon-text">{item.iconText}</span>
              )}

              <StyledText compact={COMPACT}>{item.name}</StyledText>

              {item.badge ? (
                <BadgeValue compact={COMPACT}>{item.badge.value}</BadgeValue>
              ) : null}
            </NavItemButton>
          </ExternalLink>
        );
      }
      const navItem = (
        <NavItemButton
          className="navItem"
          active={activeRoute(item.path)}
          onClick={handleCloseMobileSidebar}
        >
          {item?.icon ? (
            <ListIconWrapper>
              <item.icon />
            </ListIconWrapper>
          ) : (
            <BulletIcon active={activeRoute(item.path)} />
          )}

          <StyledText compact={COMPACT}>{item.name}</StyledText>

          {item.badge ? (
            <BadgeValue compact={COMPACT}>{item.badge.value}</BadgeValue>
          ) : null}
        </NavItemButton>
      );

      if (item.path?.startsWith("/api/")) {
        return (
          <a key={index} href={item.path}>
            {navItem}
          </a>
        );
      }

      return (
        <Link key={index} href={item.path} passHref>
          {navItem}
        </Link>
      );
    });
  };
  return (
    <OverlayScrollbar
      sx={{
        px: 2,
        overflowX: "hidden",
        maxHeight: `calc(100vh - ${TOP_HEADER_AREA}px)`,
      }}
    >
      {renderLevels(navigation)}
    </OverlayScrollbar>
  );
}
