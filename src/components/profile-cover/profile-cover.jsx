"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// MUI
import Box from "@mui/material/Box";
import Badge from "@mui/material/Badge";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CameraAlt from "@mui/icons-material/CameraAlt";

// GLOBAL CUSTOM COMPONENTS
import ImageUpload from "components/image-editor/image-upload";

// CUSTOM UTILS LIBRARY FUNCTION
import { initials } from "lib";

// ==============================================================

const DEFAULT_COVER = "/assets/images/banners/banner-10.png";

// The default banner is 833×173 (~4.8:1); the editor crops to that ratio and
// normalizes the source so covers stay portable across the storefront.
const COVER_ASPECT = 833 / 173;
const AVATAR_ASPECT = 1;

function CameraButton({ id, ...props }) {
  return <ImageUpload id={id} aspect={AVATAR_ASPECT} outputWidth={512} title="Edit image" {...props}>
      <Button size="small" component="span" color="secondary" sx={{
      p: "6px",
      height: "auto",
      borderRadius: "50%",
      bgcolor: "info.100",
      ":hover": {
        backgroundColor: "grey.300"
      }
    }}>
        <CameraAlt fontSize="small" color="info" />
      </Button>
    </ImageUpload>;
}

export default function ProfileCover({
  name,
  avatar,
  cover,
  height = 173,
  avatarSize = 80
}) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(avatar || "");
  const [coverUrl, setCoverUrl] = useState(cover || "");
  const [error, setError] = useState("");

  // Persist the CDN URL onto the signed-in user's document so it is read back
  // from CloudFront on the next render, then refresh the server components.
  const persist = async patch => {
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });

    if (!response.ok) throw new Error("save_failed");

    router.refresh();
  };

  const handleAvatar = async file => {
    setError("");
    const previous = avatarUrl;
    setAvatarUrl(file.url);

    try {
      await persist({ avatar: file.url });
    } catch {
      setAvatarUrl(previous);
      setError("We could not save your avatar. Please try again.");
    }
  };

  const handleCover = async file => {
    setError("");
    const previous = coverUrl;
    setCoverUrl(file.url);

    try {
      await persist({ cover: file.url });
    } catch {
      setCoverUrl(previous);
      setError("We could not save your cover. Please try again.");
    }
  };

  return <Box mb={3}>
      <Box height={`${height}px`} overflow="hidden" borderRadius="10px" position="relative" sx={{
      background: `url(${coverUrl || DEFAULT_COVER}) center/cover`
    }}>
        <Box position="absolute" bottom={`${Math.round(height * 0.12)}px`} left={24}>
          <Badge overlap="circular" anchorOrigin={{
          vertical: "bottom",
          horizontal: "right"
        }} badgeContent={<CameraButton id="avatar-image" onUploaded={handleAvatar} />}>
            <Avatar alt={name || "user"} src={avatarUrl || undefined} sx={{
            width: avatarSize,
            height: avatarSize,
            border: "4px solid",
            borderColor: "grey.100"
          }}>
              {avatarUrl ? null : initials(name)}
            </Avatar>
          </Badge>
        </Box>

        <Box position="absolute" top={20} right={20}>
          <CameraButton id="cover-image" aspect={COVER_ASPECT} outputWidth={1600} title="Edit cover" onUploaded={handleCover} />
        </Box>
      </Box>

      {error ? <Typography variant="body2" color="error" mt={1}>
          {error}
        </Typography> : null}
    </Box>;
}
