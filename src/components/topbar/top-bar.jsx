"use client";

import { useState } from "react";

// MUI
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import Add from "@mui/icons-material/Add";
import Remove from "@mui/icons-material/Remove";

// STYLED COMPONENTS
import { StyledContainer, StyledRoot } from "./styles";


// ===========================================


// ===========================================

export default function Topbar({
  bgColor,
  children
}) {
  const [expand, setExpand] = useState(false);
  return <StyledRoot bgColor={bgColor} expand={expand}>
      <StyledContainer>
        {/* PEAKS SPORTS BRANDING */}
        <Box sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minWidth: 0
      }}>
          <IconButton disableRipple className="expand" onClick={() => setExpand(state => !state)}>
            {expand ? <Remove /> : <Add />}
          </IconButton>

          <Box component="img" src="/peaks-logo-white.png" alt="Peaks Sports" sx={{
          height: 18,
          width: "auto",
          display: "block",
          flexShrink: 0
        }} />

          <Typography className="pk-eyebrow" sx={{
          color: "rgba(243,240,230,0.72)",
          display: { xs: "none", md: "block" },
          whiteSpace: "nowrap"
        }}>
            Born in the mountains · Made for everywhere
          </Typography>
        </Box>

        {children}
      </StyledContainer>
    </StyledRoot>;
}
Topbar.Right = function TopbarRight({
  children
}) {
  return <div className="topbarRight">{children}</div>;
};
