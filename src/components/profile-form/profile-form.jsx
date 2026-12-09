"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField, Autocomplete } from "components/form-hook";
import ProfileCover from "components/profile-cover/profile-cover";

// DATA
import countryList from "data/countryList";

// ==============================================================

// Single account/profile editor shared by every user type (customer, vendor,
// platform admin). It always edits the same signed-in `users` document through
// `/api/profile`, so there is no per-role variant to keep in sync.

const COUNTRY_OPTIONS = countryList.map((country) => country.label);

const ERROR_MESSAGES = {
  name_required: "Please enter your name.",
  invalid_date_of_birth: "Please enter a valid birth date.",
  unauthenticated: "Your session has expired. Please sign in again.",
  not_found: "We could not find your account. Please sign in again.",
};

const validationSchema = yup.object().shape({
  first_name: yup.string().trim().required("First name is required"),
  last_name: yup.string(),
  email: yup.string(),
  contact: yup.string(),
  country: yup.string(),
  city: yup.string(),
  birthOfDate: yup.date().nullable().typeError("Enter a valid birth date"),
});

// The user document stores a single `name`; the form edits it as first/last.
function splitName(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts.shift() || "",
    last_name: parts.join(" "),
  };
}

export default function ProfileForm({ user }) {
  const router = useRouter();
  const [status, setStatus] = useState(null);

  const { first_name, last_name } = splitName(user?.name);

  const initialValues = {
    first_name,
    last_name,
    email: user?.email || "",
    contact: user?.phone || "",
    country: user?.country || "",
    city: user?.city || "",
    birthOfDate: user?.dateOfBirth ? new Date(user.dateOfBirth) : null,
  };
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(validationSchema),
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async (values) => {
    setStatus(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${values.first_name} ${values.last_name}`.trim(),
          phone: values.contact,
          country: values.country,
          city: values.city,
          dateOfBirth: values.birthOfDate
            ? new Date(values.birthOfDate).toISOString()
            : null,
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[payload?.error] ||
            "We could not save your profile. Please try again.",
        });
        return;
      }

      setStatus({ severity: "success", message: "Your profile has been updated." });
      router.refresh();
    } catch {
      setStatus({ severity: "error", message: "Network error. Please try again." });
    }
  });

  return (
    <Card sx={{ p: 3 }}>
      {/* AVATAR + COVER (uploads persist through the same /api/profile route) */}
      <ProfileCover name={user?.name} avatar={user?.avatar} cover={user?.cover} />

      <FormProvider methods={methods} onSubmit={handleSubmitForm}>
        {status ? (
          <Alert severity={status.severity} sx={{ mb: 3 }}>
            {status.message}
          </Alert>
        ) : null}

        <Grid container spacing={3}>
          <Grid size={{ md: 6, xs: 12 }}>
            <TextField fullWidth name="first_name" label="First Name" />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <TextField fullWidth name="last_name" label="Last Name" />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <TextField fullWidth disabled name="email" type="email" label="Email" />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <TextField fullWidth type="tel" label="Phone" name="contact" />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <Autocomplete
              fullWidth
              name="country"
              label="Country"
              placeholder="Select Country"
              options={COUNTRY_OPTIONS}
            />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <TextField fullWidth name="city" label="City" />
          </Grid>

          <Grid size={{ md: 6, xs: 12 }}>
            <Controller
              name="birthOfDate"
              control={control}
              render={({ field, fieldState: { error } }) => (
                <DatePicker
                  {...field}
                  label="Birth Date"
                  slotProps={{
                    textField: {
                      sx: { mb: 1 },
                      size: "small",
                      fullWidth: true,
                      error: Boolean(error),
                      helperText: error?.message || "",
                    },
                  }}
                />
              )}
            />
          </Grid>

          <Grid size={12}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              loading={isSubmitting}
            >
              Save Changes
            </Button>
          </Grid>
        </Grid>
      </FormProvider>
    </Card>
  );
}
