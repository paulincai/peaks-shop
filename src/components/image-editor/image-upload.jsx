"use client";

import { Fragment, useState } from "react";

// GLOBAL CUSTOM COMPONENTS
import ImageEditor from "./image-editor";

// UPLOADS ARE STORED IN S3 AND THE RETURNED CDN URL IS HANDED BACK TO THE CALLER
import { uploadImageFiles } from "lib/upload-client";

// ==============================================================

// Wraps a trigger element (rendered inside a <label>) with a hidden file input
// and the ImageEditor. Picked images are tuned/optimized in the editor, then
// streamed to S3 under the given allowlisted scope and the resulting CloudFront
// descriptor is delivered to onUploaded.
export default function ImageUpload({
  id,
  accept = "image/*",
  scope = "users",
  aspect = 1,
  outputWidth = 1024,
  quality = 0.85,
  title = "Edit image",
  onUploaded,
  children,
}) {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (file) {
      setError("");
      setPending(file);
    }
  };

  const handleConfirm = async (edited) => {
    setError("");

    try {
      const uploaded = await uploadImageFiles([edited], { scope });
      const descriptor = uploaded[0];

      if (descriptor) onUploaded?.(descriptor);

      setPending(null);
    } catch (uploadError) {
      setError(
        uploadError?.message === "storage_not_configured"
          ? "Image storage is not configured."
          : "We could not upload that image. Please try again.",
      );
    }
  };

  return <Fragment>
      <label htmlFor={id} style={{
      display: "inline-flex"
    }}>
        {children}
      </label>

      <input id={id} type="file" accept={accept} onChange={handleChange} style={{
      display: "none"
    }} />

      {pending ? <ImageEditor open file={pending} aspect={aspect} outputWidth={outputWidth} quality={quality} title={title} error={error} onCancel={() => {
      setPending(null);
      setError("");
    }} onConfirm={handleConfirm} /> : null}
    </Fragment>;
}
