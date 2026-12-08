import fs from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { loadSecrets, readSecrets } = require("./load-secrets.cjs");

// Mirror Next.js dev env precedence. Node's process.loadEnvFile does not
// overwrite variables that are already set, so loading the highest-priority
// file first yields the expected order and keeps the shell environment on top.
const ENV_FILES = [
  ".env.development.local",
  ".env.local",
  ".env.development",
  ".env",
];

if (typeof process.loadEnvFile === "function") {
  for (const file of ENV_FILES) {
    if (!fs.existsSync(file)) continue;

    try {
      process.loadEnvFile(file);
    } catch (error) {
      console.warn(`[dev] Could not load ${file}: ${error.message}`);
    }
  }
}

// Fill anything still unset from the git-ignored secrets file.
loadSecrets();

// The dev script always prefers the secrets file for MongoDB, even if a stale
// .env file still defines MONGODB_URI.
const secrets = readSecrets();
const mongoUri = secrets?.MONGODB_URI;

if (!mongoUri) {
  console.error("[dev] MONGODB_URI is not configured in secrets/secrets.json.");
  console.error(
    "[dev] Refusing to start so dev does not silently fall back to the local database.",
  );
  process.exit(1);
}

process.env.MONGODB_URI = String(mongoUri);

try {
  const parsed = new URL(mongoUri);
  console.log(
    `[dev] MONGODB_URI -> database "${parsed.pathname.replace(/^\//, "")}" on ${parsed.host}`,
  );
} catch {
  console.log("[dev] Loaded MONGODB_URI from the environment.");
}

const child = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev", "--port", "3012"],
  { stdio: "inherit", env: process.env },
);

child.on("error", (error) => {
  console.error("[dev] Failed to start Next.js dev server:", error);
  process.exit(1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
