// Slug helpers shared by shops, products, and categories. Keeping one slugify
// and one suffix-allocation algorithm means the slug convention cannot drift
// between the collections that reference each other by slug.

const MAX_SLUG_LENGTH = 60;
const DEFAULT_MAX_ATTEMPTS = 20;

export function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");

  return slug || "shop";
}

// Check-then-increment slug allocation. `exists` supplies the collection-specific
// uniqueness query (global for categories, per-shop for products) so the suffix
// convention stays identical everywhere.
export async function generateUniqueSlug(
  base,
  exists,
  max = DEFAULT_MAX_ATTEMPTS,
) {
  let slug = base;
  let suffix = 1;

  while (suffix < max && (await exists(slug))) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }

  return slug;
}
