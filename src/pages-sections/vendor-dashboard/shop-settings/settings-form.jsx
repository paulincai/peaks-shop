import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import MenuItem from "@mui/material/MenuItem";
import LoadingButton from "@mui/lab/LoadingButton";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider, TextField } from "components/form-hook";

// SHARED SHOP FIELD PROJECTION
import { toClientShop } from "lib/shops/fields";

const CATEGORIES = [
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "home", label: "Home & Living" },
  { value: "beauty", label: "Health & Beauty" },
  { value: "grocery", label: "Grocery" },
  { value: "other", label: "Other" },
];

const validationSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .required("Shop name is required")
    .min(2, "Shop name is too short"),
  phone: yup.string().trim().required("Shop phone is required"),
  category: yup.string().required("Please pick a category"),
  description: yup.string().trim().max(2000).notRequired(),
  address: yup.string().trim().required("Shop address is required"),
});

const ERROR_MESSAGES = {
  shop_name_required: "A shop name is required.",
  shop_name_too_short: "Shop name is too short.",
  category_required: "Please pick a category.",
  phone_required: "Shop phone is required.",
  address_required: "Shop address is required.",
};

export default function SettingsForm({ shop }) {
  const [status, setStatus] = useState(null);

  const methods = useForm({
    defaultValues: toClientShop(shop),
    resolver: yupResolver(validationSchema),
    mode: "onTouched",
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  // FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async (values) => {
    setStatus(null);

    try {
      const response = await fetch(`/api/shops/${shop.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[payload?.error] ||
            "We could not save your settings. Please try again.",
        });
        return;
      }

      if (payload?.shop) reset(toClientShop(payload.shop));
      setStatus({ severity: "success", message: "Shop settings saved." });
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again.",
      });
    }
  });

  return (
    <FormProvider methods={methods} onSubmit={handleSubmitForm}>
      <Stack spacing={3} mb={3}>
        <TextField color="info" size="medium" name="name" label="Shop Name *" />
        <TextField color="info" size="medium" name="phone" label="Shop Phone" />
        <TextField select fullWidth color="info" size="medium" name="category" placeholder="Category" label="Select Category">
          {CATEGORIES.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField rows={6} multiline fullWidth color="info" size="medium" name="description" label="Description (optional)" />

        <TextField color="info" size="medium" name="address" label="Shop Address" />
      </Stack>

      {status ? (
        <Alert severity={status.severity} sx={{ mb: 2 }}>
          {status.message}
        </Alert>
      ) : null}

      <LoadingButton loading={isSubmitting} type="submit" color="info" variant="contained">
        Save Changes
      </LoadingButton>
    </FormProvider>
  );
}
