"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Grid from "@mui/material/Grid";
import Alert from "@mui/material/Alert";
import MuiTextField from "@mui/material/TextField";
import LoadingButton from "@mui/lab/LoadingButton";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

// CUSTOM DATA MODEL

// ==============================================================

const ERROR_MESSAGES = {
  name_required: "Please enter your name.",
  invalid_date_of_birth: "Please enter a valid birth date.",
  unauthenticated: "Your session has expired. Please sign in again.",
};

// ==============================================================

export default function ProfileEditForm({
  user
}) {
  const router = useRouter();
  const [status, setStatus] = useState(null);

  const initialValues = {
    name: user.name || "",
    email: user.email || "",
    contact: user.phone || "",
    birthOfDate: user.dateOfBirth ? new Date(user.dateOfBirth) : null
  };
  const validationSchema = yup.object().shape({
    name: yup.string().trim().required("Name is required"),
    contact: yup.string(),
    birthOfDate: yup.date().nullable().typeError("Enter a valid birth date")
  });
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(validationSchema)
  });
  const {
    control,
    handleSubmit,
    formState: {
      isSubmitting
    }
  } = methods;

  // FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async values => {
    setStatus(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          phone: values.contact,
          dateOfBirth: values.birthOfDate ? new Date(values.birthOfDate).toISOString() : null
        })
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: ERROR_MESSAGES[payload?.error] || "We could not save your profile. Please try again."
        });
        return;
      }

      setStatus({ severity: "success", message: "Your profile has been updated." });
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
          <TextField fullWidth disabled name="email" type="email" label="Email" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <TextField fullWidth label="Phone" name="contact" />
        </Grid>

        <Grid size={{
        md: 6,
        xs: 12
      }}>
          <Controller name="birthOfDate" control={control} render={({
          field,
          fieldState: {
            error
          }
        }) => <DatePicker {...field} label="Birth Date" slots={{
          textField: MuiTextField
        }} slotProps={{
          textField: {
            sx: {
              mb: 1
            },
            size: "small",
            fullWidth: true,
            error: Boolean(error),
            helperText: error?.message || ""
          }
        }} />} />
        </Grid>

        <Grid size={12}>
          <LoadingButton type="submit" variant="contained" color="primary" loading={isSubmitting}>
            Save Changes
          </LoadingButton>
        </Grid>
      </Grid>
    </FormProvider>;
}
