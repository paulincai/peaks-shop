"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Grid from "@mui/material/Grid";
import Alert from "@mui/material/Alert";
import LoadingButton from "@mui/lab/LoadingButton";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

// SHARED STORE SETTINGS DEFAULTS
import {
  STORE_SETTING_DEFAULTS,
  toClientStoreSettings,
} from "lib/store-settings/shared";

const validationSchema = yup.object({
  localDeliveryDays: yup
    .number()
    .typeError("Enter a number of days")
    .min(0, "Days cannot be negative")
    .max(60, "Use 60 days or fewer")
    .required("Local delivery days are required"),
  nationalDeliveryDays: yup
    .number()
    .typeError("Enter a number of days")
    .min(0, "Days cannot be negative")
    .max(120, "Use 120 days or fewer")
    .required("National delivery days are required"),
  vatRate: yup
    .number()
    .typeError("Enter a VAT percentage")
    .min(0, "VAT cannot be negative")
    .max(100, "VAT cannot exceed 100%")
    .required("VAT rate is required"),
  shippingCharge: yup
    .number()
    .typeError("Enter a shipping charge")
    .min(0, "Shipping cannot be negative")
    .required("Shipping charge is required"),
});

const ERROR_MESSAGES = {
  localDeliveryDays_invalid: "Enter a valid local delivery number of days.",
  localDeliveryDays_out_of_range: "Local delivery days are out of range.",
  nationalDeliveryDays_invalid:
    "Enter a valid national delivery number of days.",
  nationalDeliveryDays_out_of_range: "National delivery days are out of range.",
  vatRate_invalid: "Enter a valid VAT percentage.",
  vatRate_out_of_range: "VAT must be between 0 and 100.",
  shippingCharge_invalid: "Enter a valid shipping charge.",
  shippingCharge_out_of_range: "The shipping charge is out of range.",
  update_failed: "We could not save the settings. Please try again.",
  forbidden: "You do not have permission to change store settings.",
  unauthenticated: "Sign in again to change store settings.",
};

export default function ShippingVatForm({ settings }) {
  const [status, setStatus] = useState(null);
  const methods = useForm({
    defaultValues: toClientStoreSettings(settings ?? STORE_SETTING_DEFAULTS),
    resolver: yupResolver(validationSchema),
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  const handleSubmitForm = handleSubmit(async (values) => {
    setStatus(null);

    try {
      const response = await fetch("/api/store-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localDeliveryDays: values.localDeliveryDays,
          nationalDeliveryDays: values.nationalDeliveryDays,
          vatRate: values.vatRate,
          shippingCharge: values.shippingCharge,
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[payload?.error] ||
            "We could not save the settings. Please try again.",
        });
        return;
      }

      if (payload?.settings) reset(toClientStoreSettings(payload.settings));
      setStatus({ severity: "success", message: "Store settings saved." });
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again.",
      });
    }
  });

  return (
    <FormProvider methods={methods} onSubmit={handleSubmitForm}>
      <Grid container spacing={3}>
        <Grid size={12}>
          <Typography variant="h4">Shipping and VAT</Typography>

          <Typography variant="body2" sx={{ color: "grey.600", mt: 1 }}>
            Delivery estimates are shown at checkout. Use the number of days
            that applies to each delivery area.
          </Typography>
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="number"
            name="localDeliveryDays"
            label="Local delivery (Dubai) - estimated days"
            helperText="Shown for addresses in Dubai."
          />
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="number"
            name="nationalDeliveryDays"
            label="National delivery (UAE) - estimated days"
            helperText="Shown for addresses elsewhere in the UAE."
          />
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="number"
            name="vatRate"
            label="VAT (%)"
            helperText="UAE VAT is 5%. Prices already include VAT."
          />
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="number"
            name="shippingCharge"
            label="Shipping charge (AED)"
            helperText="Leave at 0 when delivery is free."
          />
        </Grid>

        {status ? (
          <Grid size={12}>
            <Alert severity={status.severity}>{status.message}</Alert>
          </Grid>
        ) : null}

        <Grid size={12}>
          <LoadingButton
            loading={isSubmitting}
            type="submit"
            color="info"
            variant="contained"
          >
            Save Changes
          </LoadingButton>
        </Grid>
      </Grid>
    </FormProvider>
  );
}
