import uaeLocations from "data/uaeLocations";

// Country label -> { emirate/region: [city/area, ...] }. Only countries with a
// curated list get the dependent emirate and city selects; every other country
// keeps its free-text state and city fields, so the address forms degrade
// gracefully for the rest of the world. Add a new country by adding an entry
// here keyed by the exact label used in data/countryList.js.
const LOCATIONS = {
  "United Arab Emirates": uaeLocations,
};

// Whether the country has a curated emirate/region list to drive a select.
export function hasRegionData(country) {
  return Boolean(country && LOCATIONS[country]);
}

// Region (emirate) options for a country, or an empty list.
export function getRegions(country) {
  if (!country) return [];

  const locations = LOCATIONS[country];

  return locations ? Object.keys(locations) : [];
}

// City/area options for a country and region, or an empty list.
export function getCities(country, region) {
  if (!country || !region) return [];

  const locations = LOCATIONS[country];

  return locations?.[region] || [];
}
