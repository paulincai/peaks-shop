"use client";

import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
export const Card = styled("div")({
  ":hover": {
    img: {
      transform: "scale(1.1)",
    },
    ".product-actions": {
      right: 15,
    },
    ".product-view-action": {
      opacity: 1,
    },
  },
});
export const CardMedia = styled("div")(({ theme }) => ({
  aspectRatio: "1/1",
  borderRadius: 12,
  cursor: "pointer",
  overflow: "hidden",
  position: "relative",
  backgroundColor: theme.palette.grey[100],
  img: {
    transition: "0.3s",
  },
  ".quick-view-btn": {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "center",
    paddingInline: theme.spacing(1),
    pointerEvents: "none",
  },
}));
export const CardContent = styled("div")(({ theme }) => ({
  padding: "1rem",
  textAlign: "center",
  "& .title": {
    fontSize: 16,
    fontWeight: 600,
  },
  "& .category": {
    fontSize: 12,
    color: theme.palette.grey[500],
  },
  "& .price": {
    fontSize: 16,
    fontWeight: 600,
    paddingBlock: "0.25rem",
  },
}));
export const AddToCartButton = styled(IconButton)(({ theme }) => ({
  top: 15,
  right: -40,
  position: "absolute",
  backgroundColor: theme.palette.secondary.main,
  transition: "right 0.3s .1s, background-color 0.3s",
  color: "#fff",
  ":hover": {
    backgroundColor: theme.palette.secondary.dark,
  },
  ".icon": {
    fontSize: 16,
  },
}));
export const FavoriteButton = styled(IconButton)(({ theme }) => ({
  top: 55,
  right: -40,
  position: "absolute",
  backgroundColor: theme.palette.secondary.main,
  transition: "right 0.3s .2s, background-color 0.3s",
  color: "#fff",
  ":hover": {
    backgroundColor: theme.palette.secondary.dark,
  },
  ".icon": {
    fontSize: 16,
  },
}));
export const QuickViewButton = styled(Button)({
  opacity: 0,
  padding: "0.45rem 1.4rem",
  fontSize: 13,
  lineHeight: 1.4,
  pointerEvents: "auto",
  transition: "opacity 0.5s, background-color 0.3s",
});
