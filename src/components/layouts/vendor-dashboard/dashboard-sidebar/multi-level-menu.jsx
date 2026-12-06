import Link from "next/link";
import { usePathname } from "next/navigation";

// GLOBAL CUSTOM COMPONENT
import OverlayScrollbar from "components/overlay-scrollbar";

// LOCAL CUSTOM COMPONENT
import SidebarAccordion from "./sidebar-accordion";

// LOCAL CUSTOM HOOKS
import { useLayout } from "../dashboard-layout-context";

// SIDEBAR NAVIGATION LISTS
import { adminNavigation, vendorNavigation } from "../dashboard-navigation";

// AUTH USER TYPES
import { USER_TYPES } from "lib/auth/roles";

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
  const { COMPACT, TOP_HEADER_AREA, user, handleCloseMobileSidebar } =
    useLayout();

  // HANDLE ACTIVE CURRENT PAGE
  const activeRoute = (path) =>
    pathname === path || pathname.startsWith(`${path}/`) ? 1 : 0;
  const navigation =
    user?.userType === USER_TYPES.VENDOR_ADMIN
      ? vendorNavigation
      : user?.userType === USER_TYPES.PLATFORM_ADMIN
        ? adminNavigation
        : pathname.startsWith("/admin")
          ? adminNavigation
          : vendorNavigation;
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
