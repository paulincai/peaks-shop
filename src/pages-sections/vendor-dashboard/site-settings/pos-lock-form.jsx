"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import Alert from "@mui/material/Alert";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import LoadingButton from "@mui/lab/LoadingButton";

import BazaarSwitch from "components/BazaarSwitch";
import { FormProvider, TextField } from "components/form-hook";

import {
  POS_PIN_PATTERN,
  toClientStoreSettings,
} from "lib/store-settings/shared";

const validationSchema = yup.object({
  posLockEnabled: yup.boolean(),
  posPin: yup
    .string()
    .test("pos-pin-format", "Enter exactly 4 digits.", function (value) {
      if (!value) return true;

      return POS_PIN_PATTERN.test(value);
    }),
  posPinConfirm: yup
    .string()
    .test("pos-pin-match", "The PINs do not match.", function (value) {
      if (!this.parent.posPin) return true;

      return value === this.parent.posPin;
    }),
});

const ERROR_MESSAGES = {
  pos_pin_required: "Set a 4-digit PIN before enabling the POS lock.",
  posPin_invalid: "Enter a 4-digit PIN using numbers only.",
  posLockEnabled_invalid: "The lock setting is invalid. Refresh and try again.",
  invalid_request: "The settings request was invalid. Refresh and try again.",
  update_failed: "We could not save the settings. Please try again.",
  forbidden: "You do not have permission to change store settings.",
  unauthenticated: "Sign in again to change store settings.",
};

export default function PosLockForm({ settings }) {
  const [status, setStatus] = useState(null);
  const [hasPin, setHasPin] = useState(Boolean(settings?.hasPosPin));

  const methods = useForm({
    defaultValues: {
      ...toClientStoreSettings(settings),
      posPin: "",
      posPinConfirm: "",
    },
    resolver: yupResolver(validationSchema),
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = methods;

  const handleSubmitForm = handleSubmit(async (values) => {
    setStatus(null);

    if (values.posLockEnabled && !values.posPin && !hasPin) {
      setError("posPin", {
        type: "manual",
        message: "Set a 4-digit PIN to enable the POS lock.",
      });
      return;
    }

    try {
      const response = await fetch("/api/store-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          posLockEnabled: values.posLockEnabled,
          ...(values.posPin ? { posPin: values.posPin } : {}),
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

      if (payload?.settings) {
        const next = toClientStoreSettings(payload.settings);

        setHasPin(next.hasPosPin);
        reset({ ...next, posPin: "", posPinConfirm: "" });
      }

      setStatus({ severity: "success", message: "POS lock settings saved." });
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
          <Typography variant="h4">Point of Sale lock</Typography>

          <Typography variant="body2" sx={{ color: "grey.600", mt: 1 }}>
            Require a 4-digit PIN whenever someone opens the Point of Sale.
            Staff can lock the POS from its header at any time.
          </Typography>
        </Grid>

        <Grid size={12}>
          <Controller
            name="posLockEnabled"
            control={methods.control}
            render={({ field }) => (
              <FormControlLabel
                control={
                  <BazaarSwitch
                    checked={Boolean(field.value)}
                    onChange={(event) => field.onChange(event.target.checked)}
                  />
                }
                label="Require a PIN to open the Point of Sale"
              />
            )}
          />
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="password"
            name="posPin"
            label={hasPin ? "New 4-digit PIN" : "4-digit PIN"}
            autoComplete="new-password"
            slotProps={{
              htmlInput: {
                inputMode: "numeric",
                pattern: "[0-9]*",
                maxLength: 4,
              },
            }}
            helperText={
              hasPin
                ? "A PIN is already set. Leave this blank to keep it, or enter a new 4-digit PIN."
                : "Choose the 4-digit PIN used to unlock the POS."
            }
          />
        </Grid>

        <Grid size={{ md: 7, xs: 12 }}>
          <TextField
            fullWidth
            color="info"
            size="medium"
            type="password"
            name="posPinConfirm"
            label="Confirm PIN"
            autoComplete="new-password"
            slotProps={{
              htmlInput: {
                inputMode: "numeric",
                pattern: "[0-9]*",
                maxLength: 4,
              },
            }}
            helperText="Re-enter the new PIN."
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
