"use client";

import { useState } from "react";

// MUI
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import IconButton from "@mui/material/IconButton";
import CameraEnhance from "@mui/icons-material/CameraEnhance";

// GLOBAL CUSTOM COMPONENTS
import FlexBox from "components/flex-box/flex-box";

// CUSTOM UTILS LIBRARY FUNCTION
import { initials } from "lib";

// UPLOADS ARE STORED IN S3, THE RETURNED CDN URL IS PERSISTED AS THE AVATAR
import { uploadImageFiles } from "lib/upload-client";

export default function ProfilePicUpload({
  name,
  avatar
}) {
  const [avatarUrl, setAvatarUrl] = useState(avatar || "");
  const [uploading, setUploading] = useState(false);

  const handleChange = async event => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      const uploaded = await uploadImageFiles(files);
      const url = uploaded[0]?.url;

      if (!url) return;

      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: url })
      });

      if (!response.ok) return;

      setAvatarUrl(url);
    } catch (error) {
      console.error("[upload] Failed:", error);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return <FlexBox alignItems="flex-end" mb={4}>
      <Avatar src={avatarUrl || undefined} sx={{
      height: 60,
      width: 60
    }}>
        {avatarUrl ? null : initials(name)}
      </Avatar>

      <IconButton size="small" component="label" color="secondary" disabled={uploading} htmlFor="profile-image" sx={{
      bgcolor: "grey.300",
      ml: -2.5
    }}>
        <CameraEnhance fontSize="small" />
      </IconButton>

      <Box type="file" display="none" accept="image/*" component="input" id="profile-image" disabled={uploading} onChange={handleChange} />
    </FlexBox>;
}
