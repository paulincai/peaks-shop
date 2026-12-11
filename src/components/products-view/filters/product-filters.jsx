"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

// MUI
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Rating from "@mui/material/Rating";
import Slider from "@mui/material/Slider";
import TextField from "@mui/material/TextField";
import FormGroup from "@mui/material/FormGroup";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import { FlexBetween } from "components/flex-box";

// LOCAL CUSTOM COMPONENTS
import CheckboxLabel from "./checkbox-label";

// CUSTOM LOCAL HOOK
import useProductFilterCard from "./use-product-filter-card";

export default function ProductFilters({ filters = {} }) {
  const CATEGORIES = filters.categories || [];
  const BRANDS = filters.brands || [];
  const OTHERS = filters.others || [];
  const COLORS = filters.colors || [];
  const priceRange = filters.priceRange || { min: 0, max: 300 };
  const minPrice = Number(priceRange.min) || 0;
  const maxPrice = Number(priceRange.max) || 300;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("category") || "";
  const {
    sales,
    brands,
    rating,
    colors,
    prices,
    handleChangeBrand,
    handleChangeColor,
    handleChangePrice,
    handleChangeSales,
    handleChangeSearchParams,
    resetPrices,
  } = useProductFilterCard({ minPrice, maxPrice });

  const handleClearFilters = () => {
    resetPrices();
    router.push(pathname);
  };

  const clampPrice = (value, fallback) => {
    const number = Number(value);

    if (!Number.isFinite(number)) return fallback;

    return Math.min(maxPrice, Math.max(minPrice, Math.trunc(number)));
  };

  return (
    <div>
      {/* CATEGORY FILTER */}
      <Typography variant="h6" sx={{ mb: 1.25 }}>
        Categories
      </Typography>

      {CATEGORIES.length > 0 ? (
        CATEGORIES.map((item) => {
          const active = selectedCategory === item.value;

          return (
            <Box
              key={item.value}
              role="button"
              tabIndex={0}
              onClick={() =>
                handleChangeSearchParams("category", active ? "" : item.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleChangeSearchParams(
                    "category",
                    active ? "" : item.value,
                  );
                }
              }}
              sx={{
                py: 0.75,
                cursor: "pointer",
                color: active ? "primary.main" : "grey.600",
                fontWeight: active ? 600 : 400,
                "&:hover": { color: "primary.main" },
              }}
            >
              <Typography variant="body1" sx={{ fontSize: 14 }}>
                {item.label}
              </Typography>
            </Box>
          );
        })
      ) : (
        <Typography variant="body2" color="text.secondary">
          No categories yet
        </Typography>
      )}

      <Box component={Divider} my={3} />

      {/* PRICE FILTER */}
      <Typography variant="h6" sx={{ mb: 2 }}>
        Price Range
      </Typography>

      <Slider
        min={minPrice}
        max={maxPrice}
        size="small"
        value={prices}
        valueLabelDisplay="auto"
        valueLabelFormat={(value) => `AED ${value}`}
        onChange={(_, value) => handleChangePrice(value)}
      />

      <FlexBetween>
        <TextField
          fullWidth
          size="small"
          type="number"
          placeholder={String(minPrice)}
          value={prices[0]}
          inputProps={{ min: minPrice, max: maxPrice }}
          onChange={(event) =>
            handleChangePrice([
              Math.min(clampPrice(event.target.value, prices[0]), prices[1]),
              prices[1],
            ])
          }
        />

        <Typography variant="h5" sx={{ px: 1, color: "grey.600" }}>
          -
        </Typography>

        <TextField
          fullWidth
          size="small"
          type="number"
          placeholder={String(maxPrice)}
          value={prices[1]}
          inputProps={{ min: minPrice, max: maxPrice }}
          onChange={(event) =>
            handleChangePrice([
              prices[0],
              Math.max(clampPrice(event.target.value, prices[1]), prices[0]),
            ])
          }
        />
      </FlexBetween>

      {/* BRAND FILTER (hidden for the single-brand store) */}
      {BRANDS.length > 0 ? (
        <>
          <Box component={Divider} my={3} />
          <Typography variant="h6" sx={{ mb: 2 }}>
            Brands
          </Typography>
          <FormGroup>
            {BRANDS.map(({ label, value }) => (
              <CheckboxLabel
                key={value}
                label={label}
                checked={brands.includes(value)}
                onChange={() => handleChangeBrand(value)}
              />
            ))}
          </FormGroup>
        </>
      ) : null}

      <Box component={Divider} my={3} />

      {/* AVAILABILITY / SALE */}
      <FormGroup>
        {OTHERS.map(({ label, value }) => (
          <CheckboxLabel
            key={value}
            label={label}
            checked={sales.includes(value)}
            onChange={() => handleChangeSales(value)}
          />
        ))}
      </FormGroup>

      <Box component={Divider} my={3} />

      {/* RATING */}
      <Typography variant="h6" sx={{ mb: 2 }}>
        Ratings
      </Typography>
      <FormGroup>
        {[5, 4, 3, 2, 1].map((item) => (
          <CheckboxLabel
            key={item}
            checked={rating === item}
            onChange={() =>
              handleChangeSearchParams(
                "rating",
                rating === item ? "" : item.toString(),
              )
            }
            label={<Rating size="small" value={item} readOnly />}
          />
        ))}
      </FormGroup>

      <Box component={Divider} my={3} />

      {/* COLOR */}
      <Typography variant="h6" sx={{ mb: 2 }}>
        Colors
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {COLORS.map((item) => {
          const active = colors.includes(item.value);

          return (
            <Box
              key={item.value}
              role="button"
              tabIndex={0}
              onClick={() => handleChangeColor(item.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleChangeColor(item.value);
                }
              }}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                px: 1.25,
                py: 0.75,
                cursor: "pointer",
                border: "1px solid",
                borderColor: active ? "primary.main" : "divider",
                borderRadius: 999,
                backgroundColor: active ? "action.hover" : "transparent",
              }}
            >
              <Box
                sx={{
                  width: 16,
                  height: 16,
                  flexShrink: 0,
                  borderRadius: "50%",
                  backgroundColor: item.hex,
                  border: "1px solid",
                  borderColor:
                    item.value.toLowerCase() === "white"
                      ? "grey.400"
                      : "divider",
                }}
              />
              <Typography sx={{ fontSize: 12, fontWeight: active ? 600 : 400 }}>
                {item.label}
              </Typography>
            </Box>
          );
        })}
      </Box>

      {searchParams.size > 0 ? (
        <Button
          fullWidth
          disableElevation
          color="error"
          variant="contained"
          onClick={handleClearFilters}
          sx={{ mt: 4 }}
        >
          Clear all filters
        </Button>
      ) : null}
    </div>
  );
}
