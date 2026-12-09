import { useState } from "react";
import Link from "next/link";

// MUI
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import Avatar from "@mui/material/Avatar";
import MenuItem from "@mui/material/MenuItem";
import { styled } from "@mui/material/styles";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { USER_TYPES } from "lib/auth/roles";
import { LOGOUT_PATH } from "lib/auth/paths";

// LOCAL CUSTOM HOOK
import { useLayout } from "../dashboard-layout-context";

const ROLE_LABELS = {
  [USER_TYPES.PLATFORM_ADMIN]: "Platform Admin",
  [USER_TYPES.VENDOR_ADMIN]: "Shop Owner",
  [USER_TYPES.CUSTOMER]: "Customer",
};

// STYLED COMPONENT
const Divider = styled("div")(({ theme }) => ({
  margin: "0.5rem 0",
  border: `1px dashed ${theme.palette.grey[200]}`,
}));
export default function AccountPopover() {
  const { user, shop } = useLayout();
  const displayName = user?.name || user?.email || "Account";
  const roleName = ROLE_LABELS[user?.userType] || "Account";
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const handleClose = () => setAnchorEl(null);
  return (
    <div>
      <IconButton
        sx={{
          padding: 0,
        }}
        aria-haspopup="true"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-expanded={open ? "true" : undefined}
        aria-controls={open ? "account-menu" : undefined}
      >
        <Avatar
          alt={displayName}
          src={user?.avatar || "/assets/images/avatars/001-man.svg"}
        />
      </IconButton>

      <Menu
        open={open}
        id="account-menu"
        anchorEl={anchorEl}
        onClose={handleClose}
        onClick={handleClose}
        transformOrigin={{
          horizontal: "right",
          vertical: "top",
        }}
        anchorOrigin={{
          horizontal: "right",
          vertical: "bottom",
        }}
        slotProps={{
          paper: {
            elevation: 0,
            sx: {
              mt: 1,
              boxShadow: 2,
              minWidth: 200,
              maxWidth: 240,
              borderRadius: "8px",
              overflow: "visible",
              "& .MuiList-root": {
                paddingTop: 0,
              },
              border: "1px solid",
              borderColor: "grey.200",
              "& .MuiMenuItem-root:hover": {
                backgroundColor: "grey.200",
              },
              "&:before": {
                top: 0,
                right: 14,
                zIndex: 0,
                width: 10,
                height: 10,
                content: '""',
                display: "block",
                position: "absolute",
                borderTop: "1px solid",
                borderLeft: "1px solid",
                borderColor: "grey.200",
                bgcolor: "grey.100",
                transform: "translateY(-50%) rotate(45deg)",
              },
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
          <Typography variant="h6" noWrap title={displayName}>
            {displayName}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              fontSize: 12,
              color: "grey.500",
            }}
          >
            {shop?.name ? `${roleName} · ${shop.name}` : roleName}
          </Typography>
        </Box>

        <MenuItem component={Link} href="/profile">
          Profile
        </MenuItem>
        <MenuItem component={Link} href="/orders">
          My Orders
        </MenuItem>
        <MenuItem component={Link} href="/profile">
          Settings
        </MenuItem>
        <Divider />
        <MenuItem component="a" href={LOGOUT_PATH}>
          Logout
        </MenuItem>
      </Menu>
    </div>
  );
}
