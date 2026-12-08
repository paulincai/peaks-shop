"use client";

import Link from "components/smart-link";

// MUI
import Badge from "@mui/material/Badge";
import IconButton from "@mui/material/IconButton";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";

// GLOBAL CUSTOM HOOK
import useCart from "hooks/useCart";
export default function HeaderCart() {
  const {
    state
  } = useCart();
  return <Badge badgeContent={state.cart.length} sx={{
    "& .MuiBadge-badge": {
      backgroundColor: "common.bone",
      color: "common.ink",
      top: 6,
      right: 6
    }
  }}>
      <IconButton LinkComponent={Link} href="/mini-cart">
        <ShoppingBagOutlined sx={{
        color: "common.bone"
      }} />
      </IconButton>
    </Badge>;
}