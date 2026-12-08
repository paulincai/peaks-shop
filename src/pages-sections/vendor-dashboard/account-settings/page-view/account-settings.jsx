"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Alert from "@mui/material/Alert";
import LoadingButton from "@mui/lab/LoadingButton";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

// LOCAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";
import CoverPicSection from "../cover-pic-section";

const ERROR_MESSAGES = {
  name_required: "Please enter your name.",
  unauthenticated: "Your session has expired. Please sign in again.",
  not_found: "We could not find your account. Please sign in again."
};

const validationSchema = yup.object().shape({
  contact: yup.string(),
  last_name: yup.string(),
  first_name: yup.string().trim().required("First name is required"),
  email: yup.string()
});

// The user document stores a single `name`; the form edits it as first/last.
function splitName(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts.shift() || "",
    last_name: parts.join(" ")
  };
}

export default function AccountSettingsPageView({ user }) {
  const router = useRouter();
  const [status, setStatus] = useState(null);

  const { first_name, last_name } = splitName(user?.name);

  const initialValues = {
    first_name,
    last_name,
    email: user?.email || "",
    contact: user?.phone || ""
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
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${values.first_name} ${values.last_name}`.trim(),
          phone: values.contact
        })
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: ERROR_MESSAGES[payload?.error] || "We could not save your account. Please try again."
        });
        return;
      }

      setStatus({ severity: "success", message: "Your account has been updated." });
      router.refresh();
    } catch {
      setStatus({ severity: "error", message: "Network error. Please try again." });
    }
  });
  return <PageWrapper title="Account Setting">
      <Card className="p-2">
        {/* COVER SECTION */}
        <CoverPicSection />

        {/* FORM SECTION */}
        <FormProvider methods={methods} onSubmit={handleSubmitForm}>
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
              <TextField fullWidth size="medium" name="first_name" label="First Name" />
            </Grid>

            <Grid size={{
            md: 6,
            xs: 12
          }}>
              <TextField fullWidth size="medium" name="last_name" label="Last Name" />
            </Grid>

            <Grid size={{
            md: 6,
            xs: 12
          }}>
              <TextField fullWidth disabled name="email" type="email" label="Email" size="medium" />
            </Grid>

            <Grid size={{
            md: 6,
            xs: 12
          }}>
              <TextField fullWidth type="tel" size="medium" label="Phone" name="contact" />
            </Grid>

            <Grid size={12}>
              <LoadingButton type="submit" variant="contained" color="info" loading={isSubmitting}>
                Save Changes
              </LoadingButton>
            </Grid>
          </Grid>
        </FormProvider>
      </Card>
    </PageWrapper>;
}
