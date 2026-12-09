"use client";

import Container from "@mui/material/Container";
import { styled } from "@mui/material/styles";
import { layoutConstant } from "utils/constants";
export const StyledRoot = styled("div", {
  shouldForwardProp: (prop) => prop !== "bgColor",
})(({ theme, bgColor }) => ({
  fontSize: 12,
  height: layoutConstant.topbarHeight,
  color: theme.palette.secondary.contrastText,
  background: bgColor || theme.palette.common.bone,
  transition: "height 300ms ease",
  "& .menuItem": {
    minWidth: 100,
  },
  "& .marginRight": {
    marginRight: "1.25rem",
  },
  "& .handler": {
    height: layoutConstant.topbarHeight,
  },
  "& .menuTitle": {
    fontSize: 12,
    marginLeft: "0.5rem",
    fontWeight: 600,
  },
  "& .topbarRight": {
    display: "flex",
    alignItems: "center",
  },
  "& .pk-eyebrow": {
    fontSize: "clamp(0.484rem, 2.09vw, 0.726rem)",
    [theme.breakpoints.down("sm")]: {
      fontSize: "clamp(0.5324rem, 2.299vw, 0.7986rem)",
      letterSpacing: "0.1em",
    },
  },
  [theme.breakpoints.down("sm")]: {
    height: layoutConstant.topbarHeight,
    "& .MuiSvgIcon-root": {
      color: theme.palette.common.ink,
    },
  },
}));
export const StyledContainer = styled(Container)(() => ({
  height: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
}));
