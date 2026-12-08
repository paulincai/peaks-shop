// Shared product-review document -> table-field mapping, used by both the
// admin and vendor product-review tables so their reading of the review
// snapshot cannot drift apart. The stored review carries a denormalized
// snapshot of the reviewed product (id, title, thumbnail) and the customer
// name, so each table can render it without an extra lookup. This module must
// stay dependency-free so it can be imported from client components.

// The denormalized fields present on every review document.
export function reviewRowFields(doc) {
  const firstName = doc?.customer?.name?.firstName || "";
  const lastName = doc?.customer?.name?.lastName || "";

  return {
    comment: doc?.comment || "",
    productId: doc?.product?.id ?? (doc?._id != null ? String(doc._id) : ""),
    productTitle: doc?.product?.title || "",
    productImage: doc?.product?.thumbnail || "",
    customerName: `${firstName} ${lastName}`.trim(),
  };
}

// Vendor reviews table row: the flat shape keyed by the vendor table headings.
// `_id` is stringified because the document crosses the server/client
// component boundary.
export function toVendorReviewDTO(doc) {
  const fields = reviewRowFields(doc);

  return {
    id: String(doc?._id),
    rating: doc?.rating ?? 0,
    comment: fields.comment,
    name: fields.productTitle,
    image: fields.productImage,
    customer: fields.customerName,
  };
}
