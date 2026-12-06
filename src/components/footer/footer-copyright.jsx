
// MUI
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Container from "@mui/material/Container";

// GLOBAL CUSTOM COMPONENTS
import FlexBetween from "components/flex-box/flex-between";
export default function FooterCopyright({
  children
}) {
  return <div className="bg-white">
      <Box component={Divider} pt={{
      md: 8,
      xs: 3
    }} />

      <Container>
        <FlexBetween pt={2} pb={{
        sm: 10,
        md: 2
      }}>
          <p>All rights reserved. © {new Date().getFullYear()} Peaks Sports.</p>
          {children}
        </FlexBetween>
      </Container>
    </div>;
}