"use client";

import { styled } from "@mui/material/styles";
export const StyledRoot = styled("div")(({ theme }) => ({
  width: "100%",
  "& strong": {
    fontWeight: 600,
  },
  "& .price": {
    paddingTop: theme.spacing(1),
    marginBottom: theme.spacing(3),
  },
  "& .shop": {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  "& .variant-group": {
    gap: "0.5rem",
    display: "flex",
    alignItems: "center",
    "& .MuiChip-root": {
      height: 28,
      cursor: "pointer",
      borderRadius: "6px",
    },
  },
}));
export const ProductImageWrapper = styled("div")(({ theme }) => ({
  height: 500,
  display: "flex",
  overflow: "hidden",
  position: "relative",
  justifyContent: "center",
  borderRadius: theme.spacing(3),
  marginBottom: theme.spacing(6),
  backgroundColor: "white",
  border: `1px solid ${theme.palette.grey[300]}`,
  "& img": {
    objectFit: "contain",
    padding: theme.spacing(3),
  },
  [theme.breakpoints.down("sm")]: {
    height: 300,
  },
  "& + .preview-images": {
    overflow: "auto",
    display: "flex",
    gap: theme.spacing(1),
    justifyContent: "center",
  },
}));
export const PreviewImage = styled("div", {
  shouldForwardProp: (prop) => prop !== "selected",
})(({ theme, selected }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "10px",
  overflow: "hidden",
  width: 64,
  height: 64,
  cursor: "pointer",
  position: "relative",
  backgroundColor: "white",
  opacity: selected ? 1 : 0.5,
  transition: "all 0.2s ease-in-out",
  border: `1px solid ${selected ? theme.palette.primary.main : theme.palette.grey[400]}`,
}));
