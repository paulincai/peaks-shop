import { Fragment } from "react";

// MUI
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Favorite from "@mui/icons-material/Favorite";

// GLOBAL CUSTOM COMPONENT
import ProductCard1 from "components/product-cards/product-card-1";

// LOCAL CUSTOM COMPONENT
import Pagination from "../pagination";
import DashboardHeader from "../dashboard-header";

// ==================================================================

// ==================================================================

export default function WishListPageView({
  products,
  totalPages,
  page
}) {
  return <Fragment>
      {/* TOP HEADER AREA */}
      <DashboardHeader title="My Wish List" Icon={Favorite} />

      {/* PRODUCT LIST AREA */}
      {products.length > 0 ? <Grid container spacing={3}>
          {products.map(product => <Grid size={{
        lg: 4,
        sm: 6,
        xs: 12
      }} key={product.id}>
              <ProductCard1 product={product} />
            </Grid>)}
        </Grid> : <Card sx={{
      p: 4,
      textAlign: "center"
    }}>
          <Typography variant="body1" sx={{
        color: "grey.600"
      }}>
            Your wish list is empty.
          </Typography>
        </Card>}

      {/* PAGINATION AREA */}
      <Pagination count={totalPages} page={page} />
    </Fragment>;
}
