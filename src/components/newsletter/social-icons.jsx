import IconButton from "@mui/material/IconButton";

// GLOBAL CUSTOM COMPONENT
import FlexRowCenter from "components/flex-box/flex-row-center";

// CUSTOM ICON COMPONENTS
import Instagram from "icons/Instagram";
import Youtube from "icons/Youtube";
const STYLE = {
  color: "grey.800"
};
export default function SocialIcons() {
  return <FlexRowCenter mt={4} mb={2}>
      <IconButton>
        <Instagram sx={{
        ...STYLE,
        width: 20,
        height: 20
      }} />
      </IconButton>

      <IconButton>
        <Youtube sx={{
        ...STYLE,
        width: 26,
        height: 19
      }} />
      </IconButton>
    </FlexRowCenter>;
}
