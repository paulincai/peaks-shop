"use client";

// MUI
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

// STYLED COMPONENTS
import { StyledContainer, StyledRoot } from "./styles";


// ===========================================


// ===========================================

export default function Topbar({
  bgColor,
  children
}) {
  return <StyledRoot bgColor={bgColor}>
      <StyledContainer>
        {/* PEAKS SPORTS BRANDING */}
        <Box sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minWidth: 0,
        flex: 1,
        mr: 2
      }}>
          <Typography className="pk-eyebrow" sx={{
          color: "common.ink",
          whiteSpace: "nowrap",
          overflow: "hidden"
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
