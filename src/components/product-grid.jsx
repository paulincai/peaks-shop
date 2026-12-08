import Grid from "@mui/material/Grid";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import ProductCard8 from "components/product-cards/product-card-8";

// Shared catalogue grid used by the storefront home and the fashion-3 promo
// sections. Pass a `title` to render a section headline; omit it for a plain
// product listing.
export default function ProductGrid({ products, title }) {
  return (
    <Container className="mt-4">
      {title ? (
        <Typography variant="h2" sx={{ mb: 4, fontSize: 24 }}>
          {title}
        </Typography>
      ) : null}

      <Grid container spacing={3}>
        {products.map((product) => (
          <Grid size={{ md: 3, sm: 6, xs: 12 }} key={product.id}>
            <ProductCard8 product={product} />
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
