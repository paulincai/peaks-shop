// Identity for a cart line. A shopper can hold the same product in several
// sizes (or, in theory, colors), so quantity changes and removals must target
// the exact combination rather than collapsing every size into one line at the
// product id. The plain `id` stays on the line for `/products/[slug]` links.
export function cartLineKey(item) {
  const color = String(item?.color ?? "").trim();
  const size = String(item?.size ?? "").trim();

  return `${item?.id ?? ""}::${color}::${size}`;
}
