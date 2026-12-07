"use client";

import { Fragment, useState } from "react";
import Button from "@mui/material/Button";
import CameraAlt from "@mui/icons-material/CameraAlt";

import { uploadImageFiles } from "lib/upload-client";


// ==============================================================


// ==============================================================

export default function UploadButton({
  id,
  accept = "image/*",
  onUploaded,
  style = {}
}) {
  const [uploading, setUploading] = useState(false);

  // Send the picked image to S3 and surface the CDN descriptor to the caller.
  const handleChange = async event => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      const uploaded = await uploadImageFiles(files);
      onUploaded?.(uploaded);
    } catch (error) {
      console.error("[upload] Failed:", error);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return <Fragment>
      <label htmlFor={id}>
        <Button size="small" component="span" color="secondary" disabled={uploading} sx={{
        p: "6px",
        height: "auto",
        borderRadius: "50%",
        bgcolor: "info.100",
        ...style,
        ":hover": {
          backgroundColor: "grey.300"
        }
      }}>
          <CameraAlt fontSize="small" color="info" />
        </Button>
      </label>

      <input id={id} type="file" accept={accept} disabled={uploading} className="hidden" onChange={handleChange} style={{
      display: "none"
    }} />
    </Fragment>;
}
