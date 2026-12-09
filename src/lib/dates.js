// Shared dashboard date formatting. Kept dependency-free so every reader
// (platform, vendor, admin) renders dates identically and cannot drift apart.

// Stored ledger/date fixtures use the template's `DD-MM-YYYY` string form (e.g.
// "20-04-2022"), which `new Date(...)` cannot parse. Normalize that shape to an
// ISO date before parsing so those rows do not render as an empty cell.
const DD_MM_YYYY = /^(\d{2})-(\d{2})-(\d{4})$/;

export function formatDate(value) {
  if (value == null || value === "") return "";

  let parsed;

  if (typeof value === "string") {
    const match = value.match(DD_MM_YYYY);

    parsed = match
      ? new Date(`${match[3]}-${match[2]}-${match[1]}`)
      : new Date(value);
  } else {
    parsed = new Date(value);
  }

  if (Number.isNaN(parsed.getTime())) return "";

  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${parsed.getUTCFullYear()}`;
}
