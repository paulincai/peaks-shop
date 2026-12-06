// Node module-resolution hook used by scripts/seed.mjs.
//
// The template source files use two things plain Node does not resolve:
//   1. the Next.js path alias `data/*` (jsconfig.json baseUrl: "src")
//   2. extensionless relative imports (e.g. `../fashion-3/data`)
//
// This hook maps `data/*` onto src/data and retries extensionless specifiers with
// `.js` then `/index.js`, so the static seed data can be imported directly by the
// seed script without a bundler. It only touches ESM imports, never CommonJS
// require() calls from dependencies such as mongoose.

import fs from "node:fs";
import { fileURLToPath } from "node:url";

const dataRoot = new URL("../../src/data/", import.meta.url);
const lodashShim = new URL("./lodash-shim.mjs", import.meta.url).href;

function firstExistingFile(baseUrl) {
  for (const candidate of [
    baseUrl.href,
    `${baseUrl.href}.js`,
    `${baseUrl.href}/index.js`,
  ]) {
    try {
      if (fs.statSync(fileURLToPath(candidate)).isFile()) return candidate;
    } catch {
      // Not an existing file; try the next candidate.
    }
  }
  return null;
}

export function resolve(specifier, context, nextResolve) {
  const isEsm =
    Array.isArray(context.conditions) && context.conditions.includes("import");

  if (isEsm && specifier === "lodash") {
    return nextResolve(lodashShim, context);
  }

  if (isEsm && specifier.startsWith("data/")) {
    const found = firstExistingFile(
      new URL(specifier.slice("data/".length), dataRoot),
    );
    if (found) return nextResolve(found, context);
  }

  const isRelative = specifier.startsWith("./") || specifier.startsWith("../");
  const hasExtension = /\.[a-z0-9]+$/i.test(specifier);
  if (isEsm && isRelative && !hasExtension && context.parentURL) {
    const found = firstExistingFile(new URL(specifier, context.parentURL));
    if (found) return nextResolve(found, context);
  }

  return nextResolve(specifier, context);
}
