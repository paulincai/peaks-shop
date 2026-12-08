const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_SECRETS_FILE = path.join(
  __dirname,
  "..",
  "secrets",
  "secrets.json",
);

function readSecrets() {
  const file = process.env.SECRETS_FILE || DEFAULT_SECRETS_FILE;

  if (!fs.existsSync(file)) return null;

  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`Failed to parse secrets file ${file}: ${error.message}`);
  }
}

function loadSecrets() {
  const file = process.env.SECRETS_FILE || DEFAULT_SECRETS_FILE;
  const parsed = readSecrets();

  if (!parsed) {
    // Not fatal: production provisions real env vars instead of this file. The
    // warning keeps a missing/unconfigured setup from failing silently.
    console.warn(
      `[secrets] No secrets file at ${file}; relying on existing environment variables.`,
    );
    return;
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (value != null && process.env[key] === undefined) {
      process.env[key] = String(value);
    }
  }
}

module.exports = { loadSecrets, readSecrets, DEFAULT_SECRETS_FILE };
