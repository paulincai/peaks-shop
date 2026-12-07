// Browser helper that streams selected images to POST /api/upload, which stores
// them in S3 and returns their CloudFront URLs. Returns descriptors shaped like
// { name, key, url, preview, type, size } so widgets can render and submit them.
export async function uploadImageFiles(files) {
  const list = Array.from(files || []);

  if (list.length === 0) return [];

  const form = new FormData();

  list.forEach((file) => form.append("files", file, file.name));

  const response = await fetch("/api/upload", { method: "POST", body: form });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || "upload_failed");
  }

  return data?.files || [];
}
