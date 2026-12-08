import sharp from "sharp";

// Product photography is normalized on the way into storage so every product
// image the platform serves is a portable, optimized WebP. This runs on the
// server in POST /api/upload for the "products" scope, which makes it apply to
// every future upload made through the product image upload widget (the vendor
// product form's DropZone), not just to one-off seed jobs.
//
// Sharp is a direct production dependency and already ships with the app. The
// transform auto-orients from EXIF, bounds the largest edge so uploads cannot
// bloat storage/CDN cost, and encodes WebP at a visually lossless-ish quality.

export const PRODUCT_IMAGE_MAX_EDGE = 2000;
export const PRODUCT_IMAGE_WEBP_QUALITY = 82;

export async function optimizeProductImage(
  buffer,
  {
    maxEdge = PRODUCT_IMAGE_MAX_EDGE,
    quality = PRODUCT_IMAGE_WEBP_QUALITY,
  } = {},
) {
  return sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality, effort: 5 })
    .toBuffer();
}
