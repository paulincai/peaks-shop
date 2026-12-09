"use client";

import { useEffect, useState } from "react";
import Link from "components/smart-link";

// MUI
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import Avatar from "@mui/material/Avatar";
import MenuItem from "@mui/material/MenuItem";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";

import { LOGOUT_PATH } from "lib/auth/paths";
import { USER_TYPES } from "lib/auth/roles";

// GLOBAL CUSTOM CONTEXT
import { useEmbedBasePath } from "contexts/EmbedContext";

// The account state is shared by every header instance on the page (desktop and
// mobile) so they only ever trigger one request to the session endpoint. Only a
// definitive response (200 or 401) is cached; a transient failure must not be
// remembered as "signed out".
let cachedUser;
let inflightRequest;

function loadCurrentUser() {
  if (!inflightRequest) {
    inflightRequest = fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) return { resolved: true, user: null };
        if (!response.ok) return { resolved: false, user: null };

        const user = await response.json().catch(() => null);
        return { resolved: true, user: user || null };
      })
      .catch(() => ({ resolved: false, user: null }))
      .then((result) => {
        if (result.resolved) cachedUser = result.user;
        inflightRequest = undefined;
        return result;
      });
  }

  return inflightRequest;
}

export default function HeaderAccount() {
  const [user, setUser] = useState(() => cachedUser ?? null);
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  // Inside the embeddable shop only shopper-facing account links are shown;
  // vendor/admin and shop-onboarding functions belong to the standalone shop.
  const embedded = Boolean(useEmbedBasePath());

  useEffect(() => {
    let active = true;

    const sync = () => {
      loadCurrentUser().then((result) => {
        if (active && result.resolved) setUser(result.user);
      });
    };

    sync();
    window.addEventListener("focus", sync);

    return () => {
      active = false;
      window.removeEventListener("focus", sync);
    };
  }, []);

  if (!user) {
    return (
      <IconButton
        LinkComponent={Link}
        href="/login"
        aria-label="Sign in"
        color="inherit"
      >
        <AccountCircleOutlined sx={{ color: "common.bone" }} />
      </IconButton>
    );
  }

  const displayName = user.name || user.email || "Account";
  const isVendor = user.userType === USER_TYPES.VENDOR_ADMIN;
  const isPlatformAdmin = user.userType === USER_TYPES.PLATFORM_ADMIN;

  return (
    <>
      <IconButton
        color="inherit"
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label="Account menu"
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        aria-controls={open ? "header-account-menu" : undefined}
      >
        <Avatar
          alt={displayName}
          src={user.avatar || "/assets/images/avatars/001-man.svg"}
          sx={{ width: 32, height: 32 }}
        >
          {displayName.charAt(0).toUpperCase()}
        </Avatar>
      </IconButton>

      <Menu
        open={open}
        id="header-account-menu"
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        onClick={() => setAnchorEl(null)}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        slotProps={{
          paper: {
            elevation: 0,
            sx: {
              mt: 1,
              minWidth: 200,
              maxWidth: 240,
              boxShadow: 2,
              borderRadius: "8px",
              overflow: "visible",
              "& .MuiList-root": {
                paddingTop: 0,
              },
              border: "1px solid",
              borderColor: "grey.200",
              "& .MuiMenuItem-root:hover": { backgroundColor: "grey.200" },
            },
          },
        }}
      >
        <Box
          px={2}
          py={1.5}
          sx={{
            bgcolor: "grey.100",
            borderBottom: "1px solid",
            borderColor: "grey.200",
            borderTopLeftRadius: "7px",
            borderTopRightRadius: "7px",
          }}
        >
          <Typography variant="subtitle2" noWrap title={displayName}>
            {displayName}
          </Typography>
        </Box>

        <MenuItem component={Link} href="/profile">
          Profile
        </MenuItem>
        <MenuItem component={Link} href="/orders">
          My Orders
        </MenuItem>
        <MenuItem component={Link} href="/support-tickets">
          Support
        </MenuItem>
        {!embedded && isVendor && user.shop?.slug ? (
          <MenuItem
            component={Link}
            href={`/vendor/${user.shop.slug}/dashboard`}
          >
            {user.shop.name ? `Manage ${user.shop.name}` : "Manage shop"}
          </MenuItem>
        ) : null}
        {!embedded ? (
          <MenuItem component={Link} href="/shops/create">
            Create Shop
          </MenuItem>
        ) : null}
        {!embedded && isPlatformAdmin ? (
          <MenuItem component={Link} href="/admin/dashboard">
            Platform Admin
          </MenuItem>
        ) : null}
        <MenuItem component="a" href={LOGOUT_PATH}>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
}
