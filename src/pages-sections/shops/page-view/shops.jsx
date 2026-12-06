import Grid from "@mui/material/Grid";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import { FlexBetween } from "components/flex-box";

// LOCAL CUSTOM COMPONENT
import ShopCard from "../shop-card";
import ShopPagination from "../shop-pagination";

// CUSTOM DATA MODEL


// =============================================


// =============================================

export default function ShopsPageView({
  totalShops,
  totalPages,
  firstIndex,
  lastIndex,
  shops
}) {
  return <Container className="mt-2 mb-3">
      <FlexBetween sx={{ mb: 3 }} gap={2}>
        <Typography variant="h2">All Shops</Typography>

        <Button
          href="/shops/create"
          color="primary"
          variant="contained"
        >
          Open your shop
        </Button>
      </FlexBetween>

      {/* ALL SHOP LIST AREA */}
      <Grid container spacing={3}>
        {shops.map(item => <Grid size={{
        lg: 4,
        sm: 6,
        xs: 12
      }} key={item.id}>
            <ShopCard name={item.name} slug={item.slug} phone={item.phone} address={item.address} coverPicture={item.coverPicture} profilePicture={item.profilePicture} />
          </Grid>)}
      </Grid>

      {/* PAGINATION AREA */}
      <ShopPagination lastIndex={lastIndex} firstIndex={firstIndex} totalPages={totalPages} totalShops={totalShops} />
    </Container>;
}
