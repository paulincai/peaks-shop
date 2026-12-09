"use client";

import { useState } from "react";
import Link from "components/smart-link";

// MUI
import Grid from "@mui/material/Grid";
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

export default function ProductIntro({ product, embedded = false }) {
  const hasSizes = normalizeSizes(product).length > 0;
  const available = isProductAvailable(product);
  const [selectedSize, setSelectedSize] = useState("");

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

          {/* PRODUCT BRAND */}
          {product.brand && (
            <p className="brand">
              Brand: <strong>{product.brand}</strong>
            </p>
          )}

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

          {/* SHOP NAME */}
          {!embedded && product.shop && (
            <p className="shop">
              Sold By:
              <Link href={`/shops/${product.shop.slug}`}>
                <strong>{product.shop.name}</strong>
              </Link>
            </p>
          )}
        </Grid>
      </Grid>
    </StyledRoot>
  );
}
