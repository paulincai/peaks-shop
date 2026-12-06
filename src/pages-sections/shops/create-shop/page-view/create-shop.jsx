"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";
import LoadingButton from "@mui/lab/LoadingButton";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

const STEPS = ["Shop basics", "Branding", "Address", "Review"];

const CATEGORIES = [
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "home", label: "Home & Living" },
  { value: "beauty", label: "Health & Beauty" },
  { value: "grocery", label: "Grocery" },
  { value: "other", label: "Other" },
];

const STEP_FIELDS = [
  ["name", "category", "phone"],
  ["profilePicture", "coverPicture", "description"],
  ["address"],
  [],
];

const urlField = (label) =>
  yup
    .string()
    .trim()
    .test("url", `${label} must be a valid URL`, (value) =>
      !value ? true : /^https?:\/\/.+/i.test(value),
    )
    .notRequired();

const validationSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .required("Shop name is required")
    .min(2, "Shop name is too short"),
  category: yup.string().required("Please pick a category"),
  phone: yup.string().trim().required("Shop phone is required"),
  profilePicture: urlField("Logo image"),
  coverPicture: urlField("Cover image"),
  description: yup.string().trim().max(2000).notRequired(),
  address: yup.string().trim().required("Shop address is required"),
});

const EMPTY_VALUES = {
  name: "",
  category: "",
  phone: "",
  profilePicture: "",
  coverPicture: "",
  description: "",
  address: "",
};

const ERROR_MESSAGES = {
  shop_name_required: "A shop name is required.",
  shop_name_too_short: "Shop name is too short.",
  category_required: "Please pick a category.",
  phone_required: "Shop phone is required.",
  address_required: "Shop address is required.",
  slug_conflict:
    "That shop name is already taken. Try a slightly different name.",
};

export default function CreateShopPageView({ user, existingShop = null }) {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(0);
  const [submitError, setSubmitError] = useState(null);
  const [created, setCreated] = useState(null);

  const methods = useForm({
    defaultValues: EMPTY_VALUES,
    resolver: yupResolver(validationSchema),
    mode: "onTouched",
  });

  const {
    control,
    handleSubmit,
    trigger,
    reset,
    formState: { isSubmitting },
  } = methods;

  const values = useWatch({ control }) || EMPTY_VALUES;

  const handleNext = async () => {
    const fields = STEP_FIELDS[activeStep];

    if (fields.length > 0) {
      const valid = await trigger(fields);
      if (!valid) return;
    }

    setActiveStep((step) => step + 1);
  };

  const handleBack = () => setActiveStep((step) => Math.max(0, step - 1));

  const handleSubmitForm = handleSubmit(async (formValues) => {
    setSubmitError(null);

    try {
      const response = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formValues),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setSubmitError(
          ERROR_MESSAGES[payload?.error] ||
            "We could not create your shop. Please try again.",
        );
        return;
      }

      setCreated(payload.shop);
    } catch {
      setSubmitError("Network error. Please try again.");
    }
  });

  const handleReset = () => {
    reset(EMPTY_VALUES);
    setCreated(null);
    setSubmitError(null);
    setActiveStep(0);
  };

  if (created) {
    return (
      <Box className="mt-2 mb-4">
        <Card sx={{ p: 4, maxWidth: 620, mx: "auto" }}>
          <Typography variant="h4" sx={{ mb: 1 }}>
            Your shop is live
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {created.name} has been created. You can now manage products,
            payouts, and settings from your vendor dashboard.
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => router.push(`/vendor/${created.slug}/dashboard`)}
            >
              Go to vendor dashboard
            </Button>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => router.push(`/shops/${created.slug}`)}
            >
              View shop page
            </Button>
            <Button variant="text" color="primary" onClick={handleReset}>
              Create another shop
            </Button>
          </Stack>
        </Card>
      </Box>
    );
  }

  return (
    <Box className="mt-2 mb-4">
      <Card sx={{ p: { xs: 2.5, sm: 4 }, maxWidth: 760, mx: "auto" }}>
        <Typography variant="h3" sx={{ mb: 0.5 }}>
          Open your shop
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {user?.name
            ? `Signed in as ${user.name}. `
            : ""}
          Set up your shop in a few steps and start selling.
        </Typography>

        {existingShop ? (
          <Alert
            severity="info"
            sx={{ mb: 3 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() =>
                  router.push(`/vendor/${existingShop.slug}/dashboard`)
                }
              >
                Dashboard
              </Button>
            }
          >
            You already manage {existingShop.name}. You can still create
            another shop.
          </Alert>
        ) : null}

        <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <FormProvider methods={methods} onSubmit={handleSubmitForm}>
          <Stack spacing={3} sx={{ mb: 3 }}>
            {activeStep === 0 ? (
              <>
                <TextField
                  color="info"
                  size="medium"
                  name="name"
                  label="Shop name *"
                  placeholder="e.g. Peaks Outdoors"
                />
                <TextField
                  select
                  fullWidth
                  color="info"
                  size="medium"
                  name="category"
                  label="Category *"
                >
                  {CATEGORIES.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  color="info"
                  size="medium"
                  name="phone"
                  label="Shop phone *"
                  placeholder="+1 555 000 0000"
                />
              </>
            ) : null}

            {activeStep === 1 ? (
              <>
                <TextField
                  color="info"
                  size="medium"
                  name="profilePicture"
                  label="Logo image URL"
                  placeholder="https://..."
                />
                <TextField
                  color="info"
                  size="medium"
                  name="coverPicture"
                  label="Cover image URL"
                  placeholder="https://..."
                />
                <TextField
                  rows={5}
                  multiline
                  fullWidth
                  color="info"
                  size="medium"
                  name="description"
                  label="Description"
                  placeholder="Tell shoppers what your shop is about"
                />
              </>
            ) : null}

            {activeStep === 2 ? (
              <TextField
                color="info"
                size="medium"
                name="address"
                label="Shop address *"
                placeholder="Street, city, region"
              />
            ) : null}

            {activeStep === 3 ? (
              <Stack spacing={2}>
                <Stack direction="row" spacing={2} alignItems="center">
                  {values.profilePicture ? (
                    <Avatar src={values.profilePicture} alt={values.name} />
                  ) : (
                    <Avatar>{values.name?.[0] || "S"}</Avatar>
                  )}
                  <Box>
                    <Typography variant="h6">
                      {values.name || "Untitled shop"}
                    </Typography>
                    <Typography color="text.secondary">
                      {values.category || "No category"}
                    </Typography>
                  </Box>
                </Stack>
                <Divider />
                <Grid container spacing={1}>
                  <Grid size={{ xs: 4 }}>
                    <Typography color="text.secondary">Phone</Typography>
                  </Grid>
                  <Grid size={{ xs: 8 }}>
                    <Typography>{values.phone || "-"}</Typography>
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Typography color="text.secondary">Address</Typography>
                  </Grid>
                  <Grid size={{ xs: 8 }}>
                    <Typography>{values.address || "-"}</Typography>
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Typography color="text.secondary">Description</Typography>
                  </Grid>
                  <Grid size={{ xs: 8 }}>
                    <Typography sx={{ whiteSpace: "pre-wrap" }}>
                      {values.description || "-"}
                    </Typography>
                  </Grid>
                </Grid>
              </Stack>
            ) : null}
          </Stack>

          {submitError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {submitError}
            </Alert>
          ) : null}

          <Stack direction="row" spacing={1.5} justifyContent="space-between">
            <Button
              type="button"
              color="inherit"
              variant="outlined"
              onClick={handleBack}
              disabled={activeStep === 0}
            >
              Back
            </Button>

            {activeStep < STEPS.length - 1 ? (
              <Button
                type="button"
                color="primary"
                variant="contained"
                onClick={handleNext}
              >
                Continue
              </Button>
            ) : (
              <LoadingButton
                loading={isSubmitting}
                type="submit"
                color="primary"
                variant="contained"
              >
                Create shop
              </LoadingButton>
            )}
          </Stack>
        </FormProvider>
      </Card>
    </Box>
  );
}
