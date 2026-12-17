"use client";

import { useState } from "react";

// MUI
import Grid from "@mui/material/Grid";
import MuiLink from "@mui/material/Link";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// LOCAL CUSTOM COMPONENTS
import AddToCart from "./add-to-cart";
import ProductGallery from "./product-gallery";
import ProductVariantSelector from "./product-variant-selector";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
import {
  getSizeStock,
  isProductAvailable,
  normalizeSizes,
} from "lib/products/availability";

// STYLED COMPONENTS
import { StyledRoot } from "./styles";

// CUSTOM DATA MODEL

// ================================================================

// ================================================================

export default function ProductIntro({ product, reviewSummary = {} }) {
  const hasSizes = normalizeSizes(product).length > 0;
  const available = isProductAvailable(product);
  const [selectedSize, setSelectedSize] = useState("");
  const reviewCount = Number(reviewSummary.count) || 0;
  const reviewAverage = Number(reviewSummary.average) || 0;

  const selectedStock = selectedSize ? getSizeStock(product, selectedSize) : 0;

  let availabilityText = "In stock";

  if (!available) {
    availabilityText = "Not available";
  } else if (hasSizes && !selectedSize) {
    availabilityText = "Select a size";
  } else if (hasSizes) {
    availabilityText = `${selectedStock} in stock`;
  }

  return (
    <StyledRoot>
      <Grid container spacing={3} justifyContent="space-around">
        {/* IMAGE GALLERY AREA */}
        <Grid
          size={{
            lg: 5,
            md: 7,
            xs: 12,
          }}
        >
          <ProductGallery images={product.images} title={product.title} />
        </Grid>

        {/* PRODUCT INFO AREA */}
        <Grid
          size={{
            lg: 6,
            md: 5,
            xs: 12,
          }}
        >
          {/* PRODUCT NAME */}
          <Typography
            variant="h1"
            sx={{
              mb: 1,
            }}
          >
            {product.title}
          </Typography>

          {/* PRODUCT DESCRIPTION */}
          {product.description ? (
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mb: 2, maxWidth: 560, whiteSpace: "pre-line" }}
            >
              {product.description}
            </Typography>
          ) : null}

          {/* PRODUCT BRAND */}
          {product.brand && (
            <p className="brand">
              Brand: <strong>{product.brand}</strong>
            </p>
          )}

          {/* RATING SUMMARY */}
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            sx={{ mb: 1.5, rowGap: 0.5 }}
          >
            <Rating
              value={reviewAverage}
              precision={0.1}
              readOnly
              size="small"
              sx={{ color: "warning.main" }}
            />

            <Typography variant="body2" color="text.secondary">
              {reviewCount
                ? `${reviewAverage.toFixed(1)} · ${reviewCount} review${
                    reviewCount === 1 ? "" : "s"
                  }`
                : "No reviews yet"}
            </Typography>

            <MuiLink
              href="#reviews"
              variant="body2"
              sx={{ fontWeight: 600, ml: { xs: 0, sm: 0.5 } }}
            >
              Read reviews
            </MuiLink>
          </Stack>

          {/* PRODUCT COLOR & SIZE */}
          <ProductVariantSelector
            product={product}
            selectedSize={selectedSize}
            onSelectSize={setSelectedSize}
          />

          {/* PRICE & STOCK */}
          <div className="price">
            <Typography
              variant="h2"
              sx={{
                color: "primary.main",
                mb: 0.5,
                lineHeight: 1,
              }}
            >
              {currency(product.price)}
            </Typography>

            <p>{availabilityText}</p>
          </div>

          {/* ADD TO CART BUTTON */}
          <AddToCart product={product} selectedSize={selectedSize} />
        </Grid>
      </Grid>
    </StyledRoot>
  );
}
