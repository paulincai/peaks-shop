"use client";

import { Fragment } from "react";

// MUI
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";

// GLOBAL CUSTOM COMPONENTS
import { FooterPeaks } from "components/footer";
import Sticky from "components/sticky";
import { SearchInput } from "components/search-box";
import NavigationList from "components/navbar/nav-list";
import { MobileMenu } from "components/navbar/mobile-menu";
import { MobileNavigationBar } from "components/mobile-navigation";
import { Header, HeaderCart, HeaderAccount } from "components/header";
import { HeaderSearch, MobileHeader } from "components/header/mobile-header";
import { Topbar, TopbarLanguageSelector, TopbarSocialLinks } from "components/topbar";

// CUSTOM DATA MODEL


// ==============================================================


// ==============================================================

export default function ShopLayout3({
  data,
  children,
  navigation,
  showFooter = true,
  showMobileMenu = false,
  showTopbar = true,
  showLogo = true,
  showNavigation = true,
  centeredNavigation = false
}) {
  const {
    header,
    topbar,
    mobileNavigation
  } = data;
  const menuNavigation = navigation ?? header.navigation;
  const MOBILE_VERSION_HEADER = <MobileHeader>
      <MobileHeader.Left>
        {showNavigation ? <MobileMenu navigation={menuNavigation} /> : null}
      </MobileHeader.Left>

      {showLogo ? <MobileHeader.Logo logoUrl={mobileNavigation.logo} /> : null}

      <MobileHeader.Right>
        <HeaderSearch>
          <SearchInput />
        </HeaderSearch>

        <HeaderAccount />
        <HeaderCart />
      </MobileHeader.Right>
    </MobileHeader>;
  return <Fragment>
      {/* TOP BAR SECTION */}
      {showTopbar ? (
        <Topbar bgColor="#07131C">
          <Topbar.Right>
            <TopbarLanguageSelector languages={topbar.languageOptions} />
            <TopbarSocialLinks links={topbar.socials} />
          </Topbar.Right>
        </Topbar>
      ) : null}

      {/* HEADER */}
      <Sticky fixedOn={0} scrollDistance={300}>
        <Header mobileHeader={MOBILE_VERSION_HEADER}>
          {showLogo ? <Header.Logo url={header.logo} /> : null}

          {showNavigation ? (
            <Header.Mid>
              <Box mr="auto" ml={centeredNavigation ? "auto" : "2rem"}>
                <NavigationList navigation={menuNavigation} />
              </Box>
            </Header.Mid>
          ) : null}

          <Header.Right>
            <HeaderAccount />
            <HeaderCart />
          </Header.Right>
        </Header>

        <Divider />
      </Sticky>

      {/* BODY CONTENT */}
      {children}

      {/* SMALL DEVICE BOTTOM NAVIGATION */}
      {showMobileMenu ? <MobileNavigationBar navigation={mobileNavigation.version1} /> : null}

      {/* FOOTER */}
      {showFooter ? <FooterPeaks /> : null}
    </Fragment>;
}