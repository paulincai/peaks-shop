import * as yup from "yup";

import { hasRegionData } from "data/locationData";

// Single source of truth for the address form validation, aligned with the
// required fields enforced by lib/addresses (REQUIRED_FIELDS). Both the customer
// dashboard form and the checkout delivery-address form build their schemas
// here so `state`/`zip` requirements cannot drift between the two screens.
//
// `requireState` and `requireZip` let checkout ask for a complete shipping
// address; the dashboard keeps both optional. A required zip is only enforced
// outside the countries that render the emirate and area selects (the UAE has no
// postal code system).
export function addressValidationSchema({
  requireState = false,
  requireZip = false,
} = {}) {
  const state = yup.string().trim();
  const zip = yup.string().trim();

  return yup.object({
    name: yup.string().trim().required("Name is required"),
    phone: yup.string().trim().required("Phone is required"),
    street1: yup.string().trim().required("Street is required"),
    street2: yup.string(),
    city: yup.string().trim().required("City is required"),
    state: requireState ? state.required("Emirate / state is required") : state,
    country: yup.string().trim().required("Country is required"),
    zip: requireZip
      ? zip.when("country", {
          is: (country) => !hasRegionData(country),
          then: (schema) => schema.required("Zip is required"),
          otherwise: (schema) => schema,
        })
      : zip,
  });
}
