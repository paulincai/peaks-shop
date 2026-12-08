import Grid from "@mui/material/Grid";
import Container from "@mui/material/Container";

// LOCAL CUSTOM COMPONENTS
import CheckoutForm from "../checkout-form";
import CheckoutSummery from "../checkout-summery";

// API FUNCTIONS
import { getAddresses, getCheckoutUser } from "utils/__api__/checkout";
import { getStoreSettings } from "lib/store-settings";

export default async function CheckoutAlternativePageView() {
  const [user, addresses, settings] = await Promise.all([
    getCheckoutUser(),
    getAddresses(),
    getStoreSettings(),
  ]);

  return (
    <Container
      sx={{
        my: "1.5rem",
      }}
    >
      <Grid container spacing={3}>
        <Grid
          size={{
            md: 8,
            xs: 12,
          }}
        >
          <CheckoutForm
            user={user}
            deliveryAddresses={addresses}
            storeSettings={settings}
          />
        </Grid>

        <Grid
          size={{
            md: 4,
            xs: 12,
          }}
        >
          <CheckoutSummery
            vatRate={settings.vatRate}
            shippingCharge={settings.shippingCharge}
          />
        </Grid>
      </Grid>
    </Container>
  );
}
