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

// FORM FIELDS VALIDATION SCHEMA
const validationSchema = yup.object().shape({
  name: yup.string().trim().required("Name is required"),
  category: yup
    .array()
    .of(yup.string())
    .min(1, "Pick at least one category")
    .required("Category is required"),
  description: yup.string().trim().required("Description is required"),
  stock: yup.string().trim().required("Stock is required"),
  price: yup.string().trim().required("Price is required"),
  sale_price: yup.string().trim().optional(),
  tags: yup.string().optional(),
});

const ERROR_MESSAGES = {
  name_required: "A product name is required.",
  name_too_short: "The product name is too short.",
  description_required: "A description is required.",
  category_required: "Pick at least one category.",
  price_invalid: "Enter a valid price.",
  stock_invalid: "Enter a valid stock quantity.",
  sale_price_invalid: "Enter a valid sale price.",
  sale_price_exceeds_price: "The sale price cannot be higher than the price.",
  no_fields: "Nothing to update.",
};

// Converts a stored product into the form's field shape. Kept local so the form
// stays the single place that knows how the fields map onto the API.
function toFormValues(product) {
  if (!product) {
    return {
      name: "",
      tags: "",
      stock: "",
      price: "",
      sale_price: "",
      description: "",
      category: [],
      published: true,
    };
  }

  return {
    name: product.name || "",
    tags: (product.tags || []).join(", "),
    stock: product.stock === 0 ? "0" : String(product.stock ?? ""),
    price: product.price === 0 ? "0" : String(product.price ?? ""),
    sale_price:
      product.salePrice === null || product.salePrice === undefined
        ? ""
        : String(product.salePrice),
    description: product.description || "",
    category: product.categories || [],
    published: Boolean(product.published),
  };
}

function toImageFiles(images) {
  return (images || []).map((url) => ({ key: url, url, preview: url }));
}

export default function VendorProductForm({ shopSlug, product, categories = [] }) {
  const router = useRouter();
  const isEdit = Boolean(product?.id);
  const listPath = `/vendor/${shopSlug}/products`;

  const [status, setStatus] = useState(null);
  const [files, setFiles] = useState(() => toImageFiles(product?.images));

  const methods = useForm({
    defaultValues: toFormValues(product),
    resolver: yupResolver(validationSchema),
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // HANDLE UPDATE NEW IMAGE VIA DROP ZONE (files are S3 CDN descriptors)
  const handleChangeDropZone = (uploaded) => {
    setFiles((current) => [...current, ...uploaded]);
  };

  // HANDLE DELETE UPLOAD IMAGE
  const handleFileDelete = (file) => () => {
    setFiles((current) => current.filter((item) => item.key !== file.key));
  };

  // FORM SUBMIT HANDLER
  const handleSubmitForm = handleSubmit(async (values) => {
    setStatus(null);

    const payload = {
      name: values.name,
      description: values.description,
      price: Number(values.price),
      salePrice: values.sale_price === "" ? null : Number(values.sale_price),
      stock: Number(values.stock),
      tags: values.tags
        ? values.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [],
      categories: values.category,
      images: files.map((file) => file.url || file.preview).filter(Boolean),
      published: Boolean(values.published),
    };

    const url = isEdit ? `/api/products/${product.id}` : "/api/products";
    const body = isEdit ? payload : { shopSlug, ...payload };

    try {
      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[data?.error] ||
            "We could not save this product. Please try again.",
        });
        return;
      }

      router.push(listPath);
      router.refresh();
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again.",
      });
    }
  });

  return (
    <Card className="p-3">
      <FormProvider methods={methods} onSubmit={handleSubmitForm}>
        <Grid container spacing={3}>
          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              fullWidth
              name="name"
              label="Name"
              color="info"
              size="medium"
              placeholder="Name"
            />
          </Grid>

          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              select
              fullWidth
              color="info"
              size="medium"
              name="category"
              placeholder="Category"
              label="Select Category"
              slotProps={{ select: { multiple: true } }}
            >
              {categories.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={12}>
            <DropZone onChange={(uploaded) => handleChangeDropZone(uploaded)} />

            <FlexBox flexDirection="row" mt={2} flexWrap="wrap" gap={1}>
              {files.map((file) => (
                <UploadImageBox key={file.key}>
                  <Box component="img" src={file.preview || file.url} alt="" width="100%" />
                  <StyledClear onClick={handleFileDelete(file)} />
                </UploadImageBox>
              ))}
            </FlexBox>
          </Grid>

          <Grid size={12}>
            <TextField
              rows={6}
              multiline
              fullWidth
              color="info"
              size="medium"
              name="description"
              label="Description"
              placeholder="Description"
            />
          </Grid>

          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              fullWidth
              name="stock"
              color="info"
              size="medium"
              type="number"
              label="Stock"
              placeholder="Stock"
            />
          </Grid>

          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              fullWidth
              name="tags"
              label="Tags"
              color="info"
              size="medium"
              placeholder="Separated by commas"
            />
          </Grid>

          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              fullWidth
              name="price"
              color="info"
              size="medium"
              type="number"
              label="Regular Price"
              placeholder="Regular Price"
            />
          </Grid>

          <Grid size={{ sm: 6, xs: 12 }}>
            <TextField
              fullWidth
              color="info"
              size="medium"
              type="number"
              name="sale_price"
              label="Sale Price"
              placeholder="Sale Price"
            />
          </Grid>

          <Grid size={12}>
            <Checkbox color="info" name="published" label="Published" />
          </Grid>

          {status ? (
            <Grid size={12}>
              <Alert severity={status.severity}>{status.message}</Alert>
            </Grid>
          ) : null}

          <Grid size={{ sm: 6, xs: 12 }}>
            <LoadingButton
              loading={isSubmitting}
              variant="contained"
              color="info"
              type="submit"
            >
              {isEdit ? "Save changes" : "Save product"}
            </LoadingButton>
          </Grid>
        </Grid>
      </FormProvider>
    </Card>
  );
}
