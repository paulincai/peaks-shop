import Link from "next/link";
import Divider from "@mui/material/Divider";

// STYLED COMPONENT
import { StyledRoot } from "./styles";


// ==============================================================


// ==============================================================

export default function Footer({
  links
}) {
  return <StyledRoot>
      <Divider />

      <div className="links">
        {links.map(link => <Link key={link.id} href={link.url}>
            {link.title}
          </Link>)}
      </div>

      <p>All rights reserved. © {new Date().getFullYear()} Peaks Sports.</p>
    </StyledRoot>;
}