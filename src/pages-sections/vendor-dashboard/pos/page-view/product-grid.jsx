"use client";

import { useMemo } from "react";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { currency } from "lib";
import {
  isProductAvailable,
  normalizeSizes,
  totalStock,
} from "lib/products/availability";

// Sale-aware unit price, mirroring the server resolver.
function displayPrice(product) {
  const sale = product.salePrice;

  return sale !== null && sale !== undefined && sale < product.price
    ? sale
    : product.price;
}

function stockLabel(product) {
  const sizes = normalizeSizes(product);

  if (sizes.length > 0) {
    return sizes.map((entry) => `${entry.size}:${entry.stock}`).join(" · ");
  }

  return `${totalStock(product)} in stock`;
}

export default function ProductGrid({
  products = [],
  search,
  onSearchChange,
  onSelect,
}) {
  const query = search.trim().toLowerCase();

  const list = useMemo(() => {
    if (!query) return products;

    return products.filter((product) =>
      `${product.name || ""}`.toLowerCase().includes(query),
    );
  }, [products, query]);

  return (
    <Card sx={{ p: 2 }}>
      <TextField
        fullWidth
        size="medium"
        placeholder="Search products..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        sx={{ mb: 2 }}
      />

      {products.length > 0 && !products.some(isProductAvailable) ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          None of these products have stock set, so they cannot be sold yet. Add
          stock from the Products page first.
        </Alert>
      ) : null}

      {products.length === 0 ? (
        <Alert severity="info">
          No products in this shop yet. Add products and set their stock before
          ringing up a sale.
        </Alert>
      ) : list.length === 0 ? (
        <Alert severity="info">No products match your search.</Alert>
      ) : (
        <Box
          sx={{
            display: "grid",
            gap: 1.5,
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
            },
          }}
        >
          {list.map((product) => {
            const available = isProductAvailable(product);

            return (
              <ButtonBase
                key={product.id}
                onClick={() => onSelect(product)}
                disabled={!available}
                sx={{
                  display: "block",
                  textAlign: "left",
                  p: 0,
                  borderRadius: 2,
                  opacity: available ? 1 : 0.5,
                }}
              >
                <Card
                  variant="outlined"
                  sx={{
                    p: 1,
                    height: "100%",
                    borderColor: available ? undefined : "error.light",
                  }}
                >
                  <Box
                    sx={{
                      position: "relative",
                      width: "100%",
                      aspectRatio: "1 / 1",
                      mb: 1,
                      borderRadius: 2,
                      overflow: "hidden",
                      bgcolor: "grey.100",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {product.images?.[0] ? (
                      <Box
                        component="img"
                        src={product.images[0]}
                        alt={product.name}
                        sx={{
                          display: "block",
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                        }}
                      />
                    ) : (
                      <Typography variant="h5" color="text.disabled">
                        {product.name?.charAt(0)?.toUpperCase()}
                      </Typography>
                    )}
                  </Box>

                  <Typography variant="subtitle2" noWrap>
                    {product.name}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {currency(displayPrice(product))}
                  </Typography>

                  <Typography
                    variant="caption"
                    display="block"
                    color={available ? "text.secondary" : "error.main"}
                  >
                    {available ? stockLabel(product) : "Out of stock"}
                  </Typography>
                </Card>
              </ButtonBase>
            );
          })}
        </Box>
      )}
    </Card>
  );
}
