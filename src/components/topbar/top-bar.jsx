"use client";

import { useState } from "react";

// MUI
import IconButton from "@mui/material/IconButton";

// MUI ICON COMPONENTS
import Add from "@mui/icons-material/Add";
import Remove from "@mui/icons-material/Remove";

// STYLED COMPONENTS
import { LeftContent, StyledContainer, StyledRoot } from "./styles";


// ===========================================


// ===========================================

export default function Topbar({
  bgColor,
  children
}) {
  const [expand, setExpand] = useState(false);
  return <StyledRoot bgColor={bgColor} expand={expand}>
      <StyledContainer>
        <LeftContent>
          <IconButton disableRipple className="expand" onClick={() => setExpand(state => !state)}>
            {expand ? <Remove /> : <Add />}
          </IconButton>
        </LeftContent>

        {children}
      </StyledContainer>
    </StyledRoot>;
}
Topbar.Right = function ({
  children
}) {
  return <div className="topbarRight">{children}</div>;
};