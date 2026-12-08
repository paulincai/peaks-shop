
// GLOBAL CUSTOM COMPONENT
import FlexBox from "components/flex-box/flex-box";
import IconComponent from "components/IconComponent";


// ==============================================================


// ==============================================================

export default function TopbarSocialLinks({
  links
}) {
  const {
    instagram,
    youtube
  } = links;
  return <FlexBox alignItems="center" gap={1.5} color="common.ink">
      {instagram ? <LinkItem icon="Instagram" url={instagram} /> : null}
      {youtube ? <LinkItem icon="Youtube" url={youtube} /> : null}
    </FlexBox>;
}
function LinkItem({
  icon,
  url
}) {
  const size = icon === "Youtube" ? {
    width: 22,
    height: 16
  } : {
    width: 16,
    height: 16
  };
  return <a href={url} target="_blank" rel="noreferrer noopener" style={{
    display: "inline-flex"
  }}>
      <IconComponent icon={icon} sx={size} />
    </a>;
}
