import { NextResponse } from "next/server";

import { getSession } from "lib/auth/server";
import { optimizeProductImage } from "lib/storage/images";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_REQUEST_BYTES,
  MAX_UPLOAD_BYTES,
  UPLOAD_SCOPES,
  deleteImage,
  detectImageType,
  isS3Configured,
  uploadImage,
} from "lib/storage/s3";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_FILES = 10;

function error(message, status) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

export async function POST(request) {
  const session = await getSession();

  if (!session) {
    return error("unauthenticated", 401);
  }

  if (!isS3Configured()) {
    return error("storage_not_configured", 503);
  }

  // Bound peak memory before the multipart body is materialized. The header is
  // advisory but lets us reject oversized requests without buffering them.
  const declaredLength = Number(request.headers.get("content-length") || 0);

  if (declaredLength > MAX_REQUEST_BYTES) {
    return error("request_too_large", 413);
  }

  let form;

  try {
    form = await request.formData();
  } catch {
    return error("invalid_request", 400);
  }

  const files = form
    .getAll("files")
    .filter((value) => value && typeof value !== "string");

  // Optional allowlisted sub-prefix (for example "users" -> .../store/users).
  const scopeValue = form.get("scope");
  const scope =
    typeof scopeValue === "string" && scopeValue ? scopeValue : undefined;

  if (scope && !UPLOAD_SCOPES.has(scope)) {
    return error("invalid_scope", 400);
  }

  if (files.length === 0) {
    return error("no_files", 400);
  }

  if (files.length > MAX_FILES) {
    return error("too_many_files", 400);
  }

  // Validate every file up front so a mid-batch failure cannot orphan objects
  // that were already written to S3.
  let totalBytes = 0;

  for (const file of files) {
    totalBytes += file.size;

    if (file.size > MAX_UPLOAD_BYTES || totalBytes > MAX_REQUEST_BYTES) {
      return error("file_too_large", 413);
    }
  }

  const prepared = [];

  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    // Trust the content, not the client-declared MIME or filename.
    const contentType = detectImageType(buffer);

    if (!contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      return error("unsupported_type", 415);
    }

    prepared.push({ name: file.name, size: file.size, buffer, contentType });
  }

  const uploaded = [];

  try {
    for (const item of prepared) {
      // Product images are permanently normalized to optimized WebP here, so
      // every future product upload is portable and size-bounded regardless of
      // what the browser sent.
      let { buffer, contentType, size } = item;

      if (scope === "products") {
        buffer = await optimizeProductImage(buffer);
        contentType = "image/webp";
        size = buffer.length;
      }

      const { key, url } = await uploadImage({
        buffer,
        contentType,
        scope,
      });

      uploaded.push({
        name: item.name,
        key,
        url,
        preview: url,
        type: contentType,
        size,
      });
    }
  } catch (uploadError) {
    console.error("[upload] Failed to store file:", uploadError);

    // Roll back anything already written so a failed batch leaves no orphans.
    await Promise.all(
      uploaded.map((file) => deleteImage(file.key).catch(() => {})),
    );

    return error("upload_failed", 502);
  }

  return NextResponse.json({ files: uploaded }, { headers: NO_STORE });
}
