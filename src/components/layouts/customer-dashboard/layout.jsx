
// MUI
import Grid from "@mui/material/Grid";
import Container from "@mui/material/Container";

// LOCAL CUSTOM COMPONENTS
import Navigation from "./navigation";
import { NavigationProvider } from "./navigation-context";

// API FUNCTIONS
import { getNavigation } from "utils/__api__/user-dashboard";
export default async function CustomerDashboardLayout({
  children,
  embedded = false
}) {
  // The sidebar groups (with real per-shopper counts) are fetched once here on
  // the server and shared with the desktop sidebar and the DashboardHeader
  // mobile drawer through NavigationProvider.
  const navigation = await getNavigation();
  return <NavigationProvider groups={navigation}>
      <Container className="mt-2 mb-2">
        <Grid container spacing={3}>
          <Grid size={{
          lg: 3,
          xs: 12
        }} sx={{
          display: {
            xs: "none",
            lg: "block"
          }
        }}>
            <Navigation embedded={embedded} />
          </Grid>

          <Grid size={{
          lg: 9,
          xs: 12
        }}>{children}</Grid>
        </Grid>
      </Container>
    </NavigationProvider>;
}
