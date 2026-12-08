"use client";

import { usePathname, useRouter } from "next/navigation";

// MUI
import Drawer from "@mui/material/Drawer";

// GLOBAL CUSTOM COMPONENTS
import { MiniCart } from "pages-sections/mini-cart";

// The mini cart opens as an intercepted drawer inside the embed so the page the
// shopper was viewing stays visible behind it, instead of navigating to an
// empty /embed/mini-cart page (which blanked the store beneath the drawer).
export default function EmbedMiniCartDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  if (pathname !== "/embed/mini-cart") return null;
  return <Drawer open anchor="right" onClose={() => router.back()} sx={{
    zIndex: 9999
  }} PaperProps={{
    sx: {
      borderTopLeftRadius: 12,
      borderBottomLeftRadius: 12
    }
  }}>
      <MiniCart />
    </Drawer>;
}
