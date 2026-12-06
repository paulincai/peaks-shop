
// GLOBAL CUSTOM COMPONENT
import FlexBox from "components/flex-box/flex-box";
import IconComponent from "components/IconComponent";


// ==============================================================


// ==============================================================

export default function FooterSocialLinks({
  variant = "light",
  links
}) {
  const {
    instagram,
    youtube
  } = links;
  const color = variant === "dark" ? "grey.700" : "white";
  return <FlexBox className="flex" mx={-0.625} color={color}>
      {instagram ? <LinkItem icon="Instagram" url={instagram} /> : null}
      {youtube ? <LinkItem icon="Youtube" url={youtube} /> : null}
    </FlexBox>;
}
function LinkItem({
  url,
  icon
}) {
  const size = icon === "Youtube" ? {
    width: 26,
    height: 19
  } : {
    width: 20,
    height: 20
  };
  return <a href={url} target="_blank" rel="noreferrer noopenner" style={{
    display: "inline-flex"
  }}>
      <IconComponent icon={icon} sx={{
      mx: 0.5,
      ...size
    }} />
    </a>;
}
