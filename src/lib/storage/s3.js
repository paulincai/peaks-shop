import { randomUUID } from "node:crypto";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Server-side S3 helper. Configuration comes from the environment (populated
// from secrets/secrets.json in dev, real platform env vars in production):
//   AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_REGION, AWS_S3_BUCKET,
//   AWS_S3_BUCKET_PATH (key prefix), S3_CDN_BASE_URL (CloudFront origin),
//   S3_CDN_ORIGIN_PATH (optional path the distribution prepends before S3).
// Uploaded objects are served through S3_CDN_BASE_URL, falling back to the
// virtual-hosted S3 URL when no CDN is configured. An optional `scope` adds a
// fixed sub-prefix (e.g. "users") from the UPLOAD_SCOPES allowlist.

// Kept below the ~4.5 MB serverless request-body limit so the whole multipart
// request (all files plus boundaries) can still be delivered to the handler.
export const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

// Optional sub-prefixes a caller may request under AWS_S3_BUCKET_PATH. Values
// are an allowlist so a client can never write outside the configured prefix
// (for example the avatars/covers that live in `peakssports/store/users`).
export const UPLOAD_SCOPES = new Set(["users"]);

const EXTENSION_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

function config() {
  return {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_S3_REGION,
    bucket: process.env.AWS_S3_BUCKET,
    bucketPath: process.env.AWS_S3_BUCKET_PATH,
    cdnBaseUrl: process.env.S3_CDN_BASE_URL,
    cdnOriginPath: process.env.S3_CDN_ORIGIN_PATH,
  };
}

export function isS3Configured() {
  const { accessKeyId, secretAccessKey, region, bucket } = config();

  return Boolean(accessKeyId && secretAccessKey && region && bucket);
}

let client;

function getClient() {
  const { accessKeyId, secretAccessKey, region } = config();

  if (!isS3Configured()) {
    throw new Error("s3_not_configured");
  }

  if (!client) {
    client = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  return client;
}

// Normalize AWS_S3_BUCKET_PATH ("/peakssports/store/") into a key prefix
// ("peakssports/store") so keys never start or end with a stray slash.
function keyPrefix() {
  return String(config().bucketPath || "")
    .trim()
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
}

function startsWith(buffer, bytes, offset = 0) {
  if (buffer.length < offset + bytes.length) return false;

  for (let index = 0; index < bytes.length; index += 1) {
    if (buffer[offset + index] !== bytes[index]) return false;
  }

  return true;
}

// Inspect magic bytes so the stored content type/extension comes from the file
// itself, never from the client-supplied MIME or filename.
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;

  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }

  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  // "GIF87a" / "GIF89a"
  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) {
    return "image/gif";
  }

  // "RIFF"..."WEBP"
  if (
    startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(buffer, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }

  // ISO BMFF box: ....ftyp{avif|avis}
  if (startsWith(buffer, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brand = buffer.toString("latin1", 8, 12);

    if (brand === "avif" || brand === "avis") return "image/avif";
  }

  return null;
}

export function buildObjectKey(contentType, scope) {
  const prefix = keyPrefix();
  const folder = scope && UPLOAD_SCOPES.has(scope) ? scope : "";
  const fileName = `${randomUUID()}${EXTENSION_BY_TYPE[contentType] || ""}`;

  return [prefix, folder, fileName].filter(Boolean).join("/");
}

// A CloudFront distribution can prepend an origin path (for example
// "/peakssports") before forwarding a request to S3. When it does, that leading
// segment of the object key is already implied by S3_CDN_BASE_URL and must not
// be repeated in the public URL, or the request would resolve to a doubled key
// like "peakssports/peakssports/store/...".
function cdnOriginPrefix() {
  return String(config().cdnOriginPath || "")
    .trim()
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
}

export function publicUrl(key) {
  const { cdnBaseUrl, bucket, region } = config();
  const base = String(cdnBaseUrl || "").replace(/\/+$/, "");

  if (base) {
    const originPrefix = cdnOriginPrefix();
    const urlPath =
      originPrefix && key.startsWith(`${originPrefix}/`)
        ? key.slice(originPrefix.length + 1)
        : key;

    return `${base}/${urlPath}`;
  }

  if (bucket && region) {
    return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
  }

  return key;
}

export async function uploadImage({ buffer, contentType, scope }) {
  const { bucket } = config();
  const key = buildObjectKey(contentType, scope);

  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return { key, url: publicUrl(key) };
}

// Best-effort rollback so a failed batch does not leave orphaned objects.
export async function deleteImage(key) {
  const { bucket } = config();

  await getClient().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
