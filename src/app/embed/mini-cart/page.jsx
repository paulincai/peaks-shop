import { redirect } from "next/navigation";

// The mini cart is shown as an intercepted drawer over whatever page the
// shopper is viewing (see ./@modal/(.)mini-cart). On a hard load there is no
// page underneath, so send the shopper back to the embedded shop home instead
// of rendering a drawer over an empty page.
export default function EmbedMiniCartPage() {
  redirect("/embed");
}
