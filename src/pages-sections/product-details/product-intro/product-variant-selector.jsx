"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";

// CUSTOM UTILS
import { normalizeSizes } from "lib/products/availability";

// Renders the product's single color as a read-only chip (a product has one
// color, so there is nothing to switch), plus a size chip per stored size. A
// size with no stock is disabled and muted; the parent owns the selected size
// so the Add to Cart button can gate on it.
export default function ProductVariantSelector({
  product,
  selectedSize,
  onSelectSize,
}) {
  const sizes = normalizeSizes(product);
  const color = String(product?.color || "").trim();

  if (!color && sizes.length === 0) return null;

  return (
    <div className="mb-1">
      {color ? (
        <Box sx={{ mb: sizes.length > 0 ? 2 : 0 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Color
          </Typography>

          <div className="variant-group">
            <Chip
              size="small"
              variant="outlined"
              color="primary"
              label={color}
            />
          </div>
        </Box>
      ) : null}

      {sizes.length > 0 ? (
        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Size
          </Typography>

          <div className="variant-group">
            {sizes.map(({ size, stock }) => {
              const isSelected = selectedSize === size;

              return (
                <Chip
                  key={size}
                  label={size}
                  size="small"
                  variant={isSelected ? "filled" : "outlined"}
                  color={isSelected ? "primary" : "default"}
                  disabled={stock <= 0}
                  onClick={() => onSelectSize(size)}
                />
              );
            })}
          </div>
        </Box>
      ) : null}
    </div>
  );
}
