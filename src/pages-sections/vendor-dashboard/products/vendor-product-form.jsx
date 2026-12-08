"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// MUI
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import LoadingButton from "@mui/lab/LoadingButton";
import DeleteOutline from "@mui/icons-material/DeleteOutline";

// GLOBAL CUSTOM COMPONENTS
import DropZone from "components/DropZone";
import FlexBox from "components/flex-box/flex-box";
import { Checkbox, FormProvider, TextField } from "components/form-hook";

// SHARED PRODUCT FIELD HELPERS
import { readProductSizes } from "lib/products/fields";

// STYLED COMPONENTS
import { UploadImageBox, StyledClear } from "../styles";

// This catalogue only carries sizes up to XL, but not every product has every
// size. The vendor adds only the sizes a product actually stocks, so the form
// starts with no rows rather than pre-filling the full range.
const MAX_SIZE_HINT = "S, M, L or XL";

// FORM FIELDS VALIDATION SCHEMA
const validationSchema = yup.object().shape({
  name: yup.string().trim().required("Name is required"),
  category: yup
    .array()
    .of(yup.string())
    .min(1, "Pick at least one category")
    .required("Category is required"),
  description: yup.string().trim().required("Description is required"),
  color: yup.string().trim().optional(),
  sizes: yup
    .array()
    .of(
      yup.object().shape({
        size: yup.string().trim().required("Size label is required"),
        stock: yup
          .string()
          .trim()
          .required("Stock is required")
          .test(
            "non-negative-int",
            "Enter a whole number (0 or more)",
            (value) =>
              value === undefined || value === "" ? true : /^\d+$/.test(value),
          ),
      }),
    )
    .min(1, "Add at least one size")
    .required("Sizes are required"),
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
  sizes_invalid: "Enter a valid stock quantity for each size.",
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
      color: "",
      price: "",
      sale_price: "",
      description: "",
      category: [],
      published: true,
      sizes: [],
    };
  }

  // Use exactly the sizes stored on this product. Do not top up a short list
  // with defaults: if a product never had XL, it must not gain XL just by being
  // opened for editing.
  const sizeRows = readProductSizes(product.sizes).map(({ size, stock }) => ({
    size,
    stock: String(stock),
  }));

  return {
    name: product.name || "",
    tags: (product.tags || []).join(", "),
    color: product.color || "",
    price: product.price === 0 ? "0" : String(product.price ?? ""),
    sale_price:
      product.salePrice === null || product.salePrice === undefined
        ? ""
        : String(product.salePrice),
    description: product.description || "",
    category: product.categories || [],
    published: Boolean(product.published),
    sizes: sizeRows,
  };
}

function toImageFiles(images) {
  return (images || []).map((url) => ({ key: url, url, preview: url }));
}

export default function VendorProductForm({
  shopSlug,
  product,
  categories = [],
}) {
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
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = methods;

  const {
    fields: sizeFields,
    append: appendSize,
    remove: removeSize,
  } = useFieldArray({ control, name: "sizes" });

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
      // `stock` is intentionally omitted: the server derives the scalar total
      // from `sizes` so the two can never drift apart.
      color: values.color?.trim() || "",
      sizes: (values.sizes || []).map(({ size, stock }) => ({
        size: String(size).trim(),
        stock: Number(stock),
      })),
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
            <DropZone
              scope="products"
              onChange={(uploaded) => handleChangeDropZone(uploaded)}
            />

            <FlexBox flexDirection="row" mt={2} flexWrap="wrap" gap={1}>
              {files.map((file) => (
                <UploadImageBox key={file.key}>
                  <Box
                    component="img"
                    src={file.preview || file.url}
                    alt=""
                    width="100%"
                  />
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
              name="color"
              color="info"
              size="medium"
              label="Color"
              placeholder="e.g. Black"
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

          <Grid size={12}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>
              Sizes & stock
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Add only the sizes this product carries ({MAX_SIZE_HINT}). A size
              you do not add is not shown on the product page.
            </Typography>

            <FlexBox flexDirection="column" gap={1}>
              {sizeFields.map((field, index) => (
                <FlexBox
                  key={field.id}
                  alignItems="flex-start"
                  gap={1}
                  flexWrap="wrap"
                >
                  <TextField
                    name={`sizes.${index}.size`}
                    color="info"
                    size="small"
                    label="Size"
                    sx={{ width: 120 }}
                  />

                  <TextField
                    name={`sizes.${index}.stock`}
                    color="info"
                    size="small"
                    type="number"
                    label="Stock"
                    sx={{ width: 140 }}
                  />

                  <IconButton
                    aria-label="Remove size"
                    onClick={() => removeSize(index)}
                    disabled={sizeFields.length <= 1}
                  >
                    <DeleteOutline />
                  </IconButton>
                </FlexBox>
              ))}
            </FlexBox>

            <Button
              type="button"
              variant="outlined"
              size="small"
              sx={{ mt: 1 }}
              onClick={() => appendSize({ size: "", stock: "0" })}
            >
              Add size
            </Button>

            {errors.sizes?.message ? (
              <Typography color="error" variant="body2" sx={{ mt: 1 }}>
                {errors.sizes.message}
              </Typography>
            ) : null}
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
