"use client";

import { useCallback, useState } from "react";

// MUI
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

// DROPZONE
import { useDropzone } from "react-dropzone";

// UPLOADS ARE STORED IN S3, onChange RECEIVES THE RESULTING CDN DESCRIPTORS
import { uploadImageFiles } from "lib/upload-client";

// ========================================================

// ========================================================

export default function DropZone({
  onChange,
  info,
  multiple = true,
  maxFiles = 10,
  scope,
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // Upload dropped/selected files to S3 and hand the CDN descriptors upstream.
  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return;

      setError("");
      setUploading(true);

      try {
        const uploaded = await uploadImageFiles(acceptedFiles, { scope });
        onChange?.(uploaded);
      } catch (uploadError) {
        setError(uploadError?.message || "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onChange, scope],
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      maxFiles,
      multiple,
      disabled: uploading,
      accept: {
        "image/png": [".png"],
        "image/jpeg": [".jpg", ".jpeg"],
        "image/webp": [".webp"],
        "image/gif": [".gif"],
        "image/avif": [".avif"],
      },
    });

  const message = uploading
    ? "Uploading…"
    : isDragReject
      ? "Unsupported file type"
      : "Drop file here or click to upload";

  return (
    <Box
      py={6}
      px={{
        md: 10,
        xs: 4,
      }}
      display="flex"
      minHeight="200px"
      textAlign="center"
      alignItems="center"
      borderRadius="10px"
      border="1.5px dashed"
      flexDirection="column"
      borderColor="grey.300"
      justifyContent="center"
      bgcolor={isDragActive ? "grey.200" : "grey.100"}
      sx={{
        transition: "all 250ms ease-in-out",
        outline: "none",
        cursor: uploading ? "progress" : "pointer",
        opacity: uploading ? 0.7 : 1,
      }}
      {...getRootProps()}
    >
      <input {...getInputProps()} />

      <Typography
        variant="h5"
        sx={{
          color: "grey.600",
        }}
      >
        {message}
      </Typography>

      <Divider
        sx={{
          my: 3,
          span: {
            color: "text.disabled",
            px: 1,
          },
          "::before, ::after": {
            borderColor: "grey.300",
            width: 70,
          },
        }}
      >
        <span>OR</span>
      </Divider>

      <Button
        type="button"
        variant="outlined"
        color="info"
        disabled={uploading}
        sx={{
          px: 4,
          mb: 4,
        }}
      >
        Select files
      </Button>

      <Typography
        variant="body1"
        sx={{
          color: error ? "error.main" : "grey.600",
          fontSize: 13,
        }}
      >
        {error ||
          info ||
          "Drop files here or click to browse through your machine."}
      </Typography>
    </Box>
  );
}
