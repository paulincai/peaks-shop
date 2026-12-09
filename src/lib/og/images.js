import { readFile } from "node:fs/promises";
import { join } from "node:path";

import sharp from "sharp";

import { SITE_URL } from "lib/seo/site";

// Only fetch product/hero imagery from known origins. The configured storefront
// origin is trusted for relative local assets; request headers are never used
// because `request.url` reflects the client-controlled Host header.
const STATIC_ORIGINS = [
  "https://ui-lib.com",
  "https://images.unsplash.com",
  "https://res.cloudinary.com",
];

function allowedOrigins() {
  const origins = new Set(STATIC_ORIGINS);

  try {
    origins.add(new URL(SITE_URL).origin);
  } catch {
    // SITE_URL is validated in lib/seo/site, so this is only a defensive guard.
  }

  try {
    origins.add(new URL(process.env.S3_CDN_BASE_URL).origin);
  } catch {
    // S3_CDN_BASE_URL is optional outside production.
  }

  return origins;
}

function resolveImageUrl(value) {
  if (!value || typeof value !== "string") return null;

  try {
    const url = new URL(value, SITE_URL);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function isAllowedImageUrl(value) {
  const url = resolveImageUrl(value);
  if (!url) return false;

  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    return false;
  }

  return allowedOrigins().has(url.origin);
}

async function processImage(
  source,
  {
    width = 1200,
    height = 630,
    fit = "cover",
    background = "#07131C",
    quality = 86,
  } = {},
) {
  if (!source?.length) return null;

  try {
    const image = sharp(source, { failOn: "none" }).rotate();

    if (fit === "cover") {
      image.resize(width, height, { fit: "cover", position: "centre" });
    } else {
      image.resize(width, height, {
        fit: "contain",
        position: "centre",
        background,
      });
    }

    const output = await image
      .flatten({ background })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    return `data:image/jpeg;base64,${output.toString("base64")}`;
  } catch {
    return null;
  }
}

// Reads a file from the deployment's public directory. This is the preferred
// path for the storefront hero because it has no network dependency; the caller
// can fall back to a trusted-origin fetch if the file is not traced.
export async function readPublicImageDataUri(publicPath, options = {}) {
  const relative = String(publicPath || "").replace(/^\/+/, "");

  if (!relative || relative.includes("..")) return null;

  try {
    const source = await readFile(join(process.cwd(), "public", relative));
    return await processImage(source, options);
  } catch {
    return null;
  }
}

// Downloads and normalises a remote image before handing it to Satori. Fetching
// here (instead of letting the renderer fetch a remote src) lets a missing or
// slow image fall back to a branded canvas instead of failing the whole card.
export async function fetchImageDataUri(value, options = {}) {
  const url = resolveImageUrl(value);
  if (!url || !isAllowedImageUrl(value)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { accept: "image/*" },
      redirect: "manual",
      next: { revalidate: 86400 },
    });

    if (!response.ok) return null;

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return null;

    return await processImage(
      Buffer.from(await response.arrayBuffer()),
      options,
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
