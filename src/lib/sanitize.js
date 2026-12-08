// Dependency-free text sanitizers shared by the product and category field
// modules so their trimming, length caps, and array dedupe rules cannot drift
// apart. Must stay dependency-free so client components can import it.

export function cleanString(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function cleanStringArray(value, { maxItems, maxLength }) {
  if (!Array.isArray(value)) return [];

  const out = [];
  const seen = new Set();

  for (const item of value) {
    const text = cleanString(item, maxLength);
    if (!text || seen.has(text)) continue;

    seen.add(text);
    out.push(text);

    if (out.length >= maxItems) break;
  }

  return out;
}
