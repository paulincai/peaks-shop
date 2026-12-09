"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Grid from "@mui/material/Grid";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

// =============================================================

// Kept in sync with the required fields enforced by lib/addresses, so the form
// cannot submit a payload the API would reject with a field-level error.
const validationSchema = yup.object().shape({
  name: yup.string().trim().required("Name is required"),
  phone: yup.string().trim().required("Phone is required"),
  street1: yup.string().trim().required("Street is required"),
  street2: yup.string(),
  city: yup.string().trim().required("City is required"),
  state: yup.string(),
  country: yup.string().trim().required("Country is required"),
  zip: yup.string()
});

const ERROR_MESSAGES = {
  name_required: "Please enter a name.",
  phone_required: "Please enter a phone number.",
  street1_required: "Please enter a street.",
  city_required: "Please enter a city.",
  country_required: "Please enter a country.",
  unauthenticated: "Your session has expired. Please sign in again.",
  not_found: "That address no longer exists.",
  invalid_request: "Please check the address details.",
};

export default function AddressForm({
  address = {}
}) {
  const router = useRouter();
  const [status, setStatus] = useState(null);

  const initialValues = {
    name: address.name || address.title || "",
    phone: address.phone || "",
    street1: address.street1 || "",
    street2: address.street2 || "",
    city: address.city || "",
    state: address.state || "",
    country: address.country || "",
    zip: address.zip || ""
  };
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(validationSchema)
  });
  const {
    handleSubmit,
    formState: {
      isSubmitting
    }
  } = methods;

  // FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async values => {
    setStatus(null);

    try {
      const response = await fetch(`/api/addresses/${address.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: ERROR_MESSAGES[payload?.error] || "We could not save the address. Please try again."
        });
        return;
      }

      setStatus({ severity: "success", message: "Your address has been updated." });
      router.refresh();
    } catch {
      setStatus({ severity: "error", message: "Network error. Please try again." });
    }
  });

  return <FormProvider methods={methods} onSubmit={handleSubmitForm}>
      {status ? <Alert severity={status.severity} sx={{
      mb: 3
    }}>
          {status.message}
        </Alert> : null}

      <Grid container spacing={3}>
        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="name" label="Name" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="phone" label="Phone" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="street1" label="Street line 1" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="street2" label="Street line 2" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="city" label="City" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="state" label="State" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="country" label="Country" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth name="zip" label="Zip" />
        </Grid>

        <Grid size={12}>
          <Button type="submit" variant="contained" color="primary" loading={isSubmitting}>
            Save Changes
          </Button>
        </Grid>
      </Grid>
    </FormProvider>;
}
