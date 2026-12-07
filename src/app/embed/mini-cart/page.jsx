"use client";

import { useRouter } from "next/navigation";

// MUI
import Drawer from "@mui/material/Drawer";

// GLOBAL CUSTOM COMPONENTS
import { MiniCart } from "pages-sections/mini-cart";

// The mini cart opens as a drawer inside the embed instead of through the
// standalone shop's intercepted modal route.
export default function EmbedMiniCartDrawer() {
  const router = useRouter();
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
