"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Badge from "@mui/material/Badge";
import Avatar from "@mui/material/Avatar";

// LOCAL CUSTOM COMPONENT
import UploadButton from "./upload-button";

const DEFAULT_COVER = "/assets/images/banners/banner-10.png";
const DEFAULT_PROFILE = "/assets/images/faces/propic(9).png";

export default function CoverPicSection() {
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [profileUrl, setProfileUrl] = useState(DEFAULT_PROFILE);

  return <Box mb={3} height="173px" overflow="hidden" borderRadius="10px" position="relative" style={{
    background: `url(${coverUrl}) center/cover`
  }}>
      <Box position="absolute" bottom={20} left={24}>
        <Badge overlap="circular" anchorOrigin={{
        vertical: "bottom",
        horizontal: "right"
      }} badgeContent={<UploadButton id="profile-image" style={{
        bgcolor: "grey.300"
      }} onUploaded={([file]) => file?.url && setProfileUrl(file.url)} />}>
          <Avatar alt="user" src={profileUrl} sx={{
          width: 80,
          height: 80,
          border: "4px solid",
          borderColor: "grey.100"
        }} />
        </Badge>
      </Box>

      <Box position="absolute" top={20} right={20}>
        <UploadButton id="cover-image" onUploaded={([file]) => file?.url && setCoverUrl(file.url)} />
      </Box>
    </Box>;
}
