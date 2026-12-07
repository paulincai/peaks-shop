import { useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";

// MUI ICON COMPONENT
import Clear from "@mui/icons-material/Clear";

// GLOBAL CUSTOM COMPONENTS
import DropZone from "components/DropZone";
import FlexBox from "components/flex-box/flex-box";


// STYLED COMPONENTS
const UploadBox = styled("div")({
  width: 170,
  height: "auto",
  overflow: "hidden",
  borderRadius: "8px",
  position: "relative"
});
const StyledClear = styled(Clear)({
  top: 5,
  right: 5,
  fontSize: 14,
  color: "red",
  cursor: "pointer",
  position: "absolute"
});
export default function BannerSlider() {
  const [newFiles, setNewFiles] = useState([]);
  const handleFormSubmit = async e => {
    e.preventDefault();
    console.log(e);
  };
  // Descriptors carry a unique S3 key; key identity, not the filename.
  const deleteNewImage = key => {
    setNewFiles(state => state.filter(item => item.key !== key));
  };
  return <form onSubmit={handleFormSubmit} encType="multipart/form-data">
      <Grid container spacing={3}>
        <Grid size={12}>
          {/* DropZone uploads to S3 and hands back the CDN descriptors */}
          <DropZone onChange={files => setNewFiles(files)} />

          {/* PREVIEW UPLOAD IMAGES (rendered straight from the immutable CDN) */}
          {newFiles.length > 0 ? <FlexBox gap={1} mt={2}>
              {newFiles.map(file => <UploadBox key={file.key}>
                  <Box component="img" alt={file.name || "banner"} src={file.preview} sx={{
                  display: "block",
                  width: "100%",
                  height: "auto"
                }} />
                  <StyledClear onClick={() => deleteNewImage(file.key)} />
                </UploadBox>)}
            </FlexBox> : null}
        </Grid>

        <Grid size={12}>
          <Button type="submit" color="info" variant="contained">
            Save Changes
          </Button>
        </Grid>
      </Grid>
    </form>;
}
