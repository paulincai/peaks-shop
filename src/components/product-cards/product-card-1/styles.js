"use client";

import Card from "@mui/material/Card";
import { styled } from "@mui/material/styles";
export const StyledCard = styled(Card)(() => ({
  height: "100%",
  margin: "auto",
  display: "flex",
  overflow: "hidden",
  position: "relative",
  flexDirection: "column",
  justifyContent: "space-between",
  transition: "all 250ms ease-in-out",
  ":hover .hover-box": {
    opacity: 1,
  },
}));
export const ImageWrapper = styled("div")(({ theme }) => ({
  textAlign: "center",
  position: "relative",
  display: "block",
  padding: 14,
  "& > a": {
    display: "block",
    overflow: "hidden",
  },
  "& .gallery-frame": {
    display: "block",
    position: "relative",
  },
  "& .gallery-fade-out": {
    top: 0,
    left: 0,
    position: "absolute",
    animation: "galleryFadeOut 450ms ease forwards",
  },
  "@keyframes galleryFadeOut": {
    from: {
      opacity: 1,
    },
    to: {
      opacity: 0,
    },
  },
  "& .thumbs": {
    gap: 6,
    right: 10,
    bottom: 10,
    zIndex: 2,
    display: "flex",
    position: "absolute",
  },
  "& .thumb": {
    width: 34,
    height: 34,
    padding: 2,
    cursor: "pointer",
    overflow: "hidden",
    borderRadius: 6,
    opacity: 0.6,
    border: `1px solid ${theme.palette.grey[300]}`,
    backgroundColor: theme.palette.common.white,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.12)",
    transition: "opacity 0.2s ease, border-color 0.2s ease",
    "& img": {
      display: "block",
      width: "100%",
      height: "100%",
      objectFit: "cover",
    },
    ":hover": {
      opacity: 1,
    },
    "&.active": {
      opacity: 1,
      borderColor: theme.palette.primary.main,
    },
  },
  transition: "0.3s",
  ":hover .thumbnail": {
    scale: 1.06,
  },
  "& .thumbnail": {
    transition: "0.3s",
  },
}));
export const HoverIconWrapper = styled("div")(({ theme }) => ({
  zIndex: 2,
  top: "7px",
  opacity: 0,
  right: "15px",
  display: "flex",
  cursor: "pointer",
  position: "absolute",
  flexDirection: "column",
  transition: "all 0.3s ease-in-out",
  color: theme.palette.grey[500],
}));
export const ContentWrapper = styled("div")(({ theme }) => ({
  gap: 8,
  display: "flex",
  padding: "1rem",
  borderTop: `1px solid ${theme.palette.grey[200]}`,
  "& .title": {
    marginBottom: ".5rem",
  },
  "& > .content": {
    flex: "1 1 0",
    marginInlineEnd: ".5rem",
  },
  "& .size": {
    marginBottom: ".5rem",
    color: theme.palette.grey[600],
  },

  // "& .categories": { overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }
}));
