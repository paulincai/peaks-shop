// Client-side navigations to routes that no longer match a route in the
// @modal slot keep the previously matched parallel route visible (for example,
// the quick view staying open after navigating to the product page). This
// catch-all matches every other route and renders nothing, closing the modal.
export default function ModalCatchAll() {
  return null;
}
