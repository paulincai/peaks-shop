"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import LoadingButton from "@mui/lab/LoadingButton";

// GLOBAL CUSTOM COMPONENTS
import DropZone from "components/DropZone";
import FlexBox from "components/flex-box/flex-box";
import { Checkbox, FormProvider, TextField } from "components/form-hook";

// STYLED COMPONENTS
import { UploadImageBox, StyledClear } from "../styles";

// FORM FIELDS VALIDATION
const validationSchema = yup.object().shape({
  name: yup.string().trim().required("Name required")
});

const ERROR_MESSAGES = {
  name_required: "A category name is required.",
  no_fields: "Nothing to update."
};

// Converts a stored category into the form's field shape. Kept local so the form
// stays the single place that knows how the fields map onto the API.
function toFormValues(category) {
  if (!category) {
    return {
      name: "",
      parent: "",
      description: "",
      featured: false
    };
  }

  return {
    name: category.name || "",
    parent: category.parent || "",
    description: category.description || "",
    featured: Boolean(category.featured)
  };
}

function toImageFiles(images) {
  return (images || []).map(url => ({
    key: url,
    url,
    preview: url
  }));
}

// ================================================================


// ================================================================

export default function CategoryForm({
  category,
  categories = [],
  shopSlug = "",
  apiBase = "/api/admin/category",
  listPath = "/admin/categories"
}) {
  const router = useRouter();
  const isEdit = Boolean(category?.id);
  const [status, setStatus] = useState(null);
  const [files, setFiles] = useState(() => toImageFiles(category?.images));

  // A category cannot be its own parent.
  const parentOptions = categories.filter(item => item.id && item.id !== category?.id);

  const methods = useForm({
    defaultValues: toFormValues(category),
    resolver: yupResolver(validationSchema)
  });
  const {
    handleSubmit,
    formState: {
      isSubmitting
    }
  } = methods;

// HANDLE UPDATE NEW IMAGE VIA DROP ZONE (files are S3 CDN descriptors)
  const handleChangeDropZone = uploaded => {
    setFiles(current => [...current, ...uploaded]);
  };

// HANDLE DELETE UPLOAD IMAGE
  const handleFileDelete = file => () => {
    setFiles(current => current.filter(item => item.key !== file.key));
  };

// FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async values => {
    setStatus(null);

    const payload = {
      name: values.name,
      parent: values.parent || "",
      description: values.description || "",
      featured: Boolean(values.featured),
      images: files.map(file => file.url || file.preview).filter(Boolean)
    };

    const url = isEdit ? `${apiBase}/${category.id}` : apiBase;
    // A shop-scoped create must carry its shopSlug; edits resolve the shop from
    // the category itself, and the admin create has no shop.
    const body = !isEdit && shopSlug ? {
      shopSlug,
      ...payload
    } : payload;

    try {
      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: ERROR_MESSAGES[data?.error] || "We could not save this category. Please try again."
        });
        return;
      }

      router.push(listPath);
      router.refresh();
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again."
      });
    }
  });
  return <Card className="p-3">
      <FormProvider methods={methods} onSubmit={handleSubmitForm}>
        <Grid container spacing={3}>
          <Grid size={{
          sm: 6,
          xs: 12
        }}>
            <TextField fullWidth name="name" label="Name" color="info" size="medium" placeholder="Name" />
          </Grid>

          <Grid size={{
          sm: 6,
          xs: 12
        }}>
            <TextField select fullWidth color="info" size="medium" name="parent" placeholder="Parent Category" label="Select Parent Category">
              <MenuItem value="">None</MenuItem>
              {parentOptions.map(option => <MenuItem key={option.id} value={option.id}>
                  {option.name}
                </MenuItem>)}
            </TextField>
          </Grid>

          <Grid size={12}>
            <DropZone onChange={uploaded => handleChangeDropZone(uploaded)} />

            <FlexBox flexDirection="row" mt={2} flexWrap="wrap" gap={1}>
              {files.map(file => {
              return <UploadImageBox key={file.key}>
                    <Box component="img" alt="category" src={file.preview || file.url} width="100%" />
                    <StyledClear onClick={handleFileDelete(file)} />
                  </UploadImageBox>;
            })}
            </FlexBox>
          </Grid>

          <Grid size={12}>
            <TextField rows={4} multiline fullWidth color="info" size="medium" name="description" label="Description" placeholder="Description" />
          </Grid>

          <Grid size={{
          sm: 6,
          xs: 12
        }}>
            <Checkbox color="info" name="featured" label="Featured Category" />
          </Grid>

          {status ? <Grid size={12}>
              <Alert severity={status.severity}>{status.message}</Alert>
            </Grid> : null}

          <Grid size={12}>
            <LoadingButton loading={isSubmitting} variant="contained" color="info" type="submit">
              {isEdit ? "Save changes" : "Save category"}
            </LoadingButton>
          </Grid>
        </Grid>
      </FormProvider>
    </Card>;
}
