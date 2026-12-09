// Shared refund-request document -> client DTO mapping, used by both the admin
// and vendor refund readers so their projections cannot drift apart. `_id` is
// stringified because these documents cross the server/client component
// boundary.

// The columns both refund tables render; shared so the admin and vendor
// projections stay identical.
export const REFUND_FIELDS = "orderNo shopName name image amount status";

export function toRefundRequestDTO(doc) {
  const { _id, ...rest } = doc;
  return { ...rest, id: String(_id) };
}
