"use client";

import { useEffect, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";

// MUI
import Grid from "@mui/material/Grid";

// GLOBAL CUSTOM COMPONENTS
import { Autocomplete, TextField } from "components/form-hook";

// DATA
import countryList from "data/countryList";
import { getCities, getRegions, hasRegionData } from "data/locationData";

// ==============================================================

const COUNTRY_OPTIONS = countryList.map((country) => country.label);

// Keeps the current value selectable even when it is not in the curated list,
// so an address saved before the lists existed (or a free-typed entry) still
// renders instead of being silently dropped by the options.
function withCurrent(options, value) {
  return value && !options.includes(value) ? [value, ...options] : options;
}

// Amazon.ae-style address capture. When the selected country has a curated
// region list (currently the UAE) the emirate and city become dependent
// suggest-selects whose options follow the parent value; any other country
// falls back to the original free-text fields. Fields are freeSolo, so a
// district that is not listed can still be typed and submitted.
export default function LocationFields({ gridSize = { md: 6, xs: 12 } }) {
  const { control, setValue } = useFormContext();
  const country = useWatch({ control, name: "country" });
  const region = useWatch({ control, name: "state" });
  const city = useWatch({ control, name: "city" });

  const regions = getRegions(country);
  const cities = getCities(country, region);
  const usesRegions = hasRegionData(country);

  // Only clear the dependent fields once the parent value actually changes, so
  // an address loaded for editing keeps its stored emirate and area.
  const previousCountry = useRef(country);
  const previousRegion = useRef(region);

  useEffect(() => {
    if (previousCountry.current === country) return;

    previousCountry.current = country;
    previousRegion.current = "";
    setValue("state", "");
    setValue("city", "");
  }, [country, setValue]);

  // Only the curated countries cascade emirate -> city. Everywhere else `state`
  // and `city` stay independent free-text fields, so editing the state must not
  // clear a city the customer already typed.
  useEffect(() => {
    if (!usesRegions) {
      previousRegion.current = region;
      return;
    }

    if (previousRegion.current === region) return;

    previousRegion.current = region;
    setValue("city", "");
  }, [region, setValue, usesRegions]);

  return (
    <>
      <Grid size={gridSize}>
        <Autocomplete
          fullWidth
          freeSolo
          autoSelect
          name="country"
          label="Country / region"
          placeholder="Select country"
          options={withCurrent(COUNTRY_OPTIONS, country)}
        />
      </Grid>

      <Grid size={gridSize}>
        {usesRegions ? (
          <Autocomplete
            fullWidth
            freeSolo
            autoSelect
            name="state"
            label="Emirate"
            placeholder="Select emirate"
            options={withCurrent(regions, region)}
          />
        ) : (
          <TextField fullWidth name="state" label="State / region" />
        )}
      </Grid>

      <Grid size={gridSize}>
        {cities.length > 0 ? (
          <Autocomplete
            fullWidth
            freeSolo
            autoSelect
            name="city"
            label="City / area"
            placeholder="Select city or area"
            options={withCurrent(cities, city)}
          />
        ) : (
          <TextField fullWidth name="city" label="City / area" />
        )}
      </Grid>

      <Grid size={gridSize}>
        <TextField
          fullWidth
          name="zip"
          label={usesRegions ? "Postal code (optional)" : "Zip"}
        />
      </Grid>
    </>
  );
}
