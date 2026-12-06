const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_SECRETS_FILE = path.join(
  __dirname,
  "..",
  "secrets",
  "secrets.json",
);

function loadSecrets() {
  const file = process.env.SECRETS_FILE || DEFAULT_SECRETS_FILE;

  if (!fs.existsSync(file)) {
    // Not fatal: production provisions real env vars instead of this file. The
    // warning keeps a missing/unconfigured setup from failing silently.
    console.warn(
      `[secrets] No secrets file at ${file}; relying on existing environment variables.`,
    );
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`Failed to parse secrets file ${file}: ${error.message}`);
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (value != null && process.env[key] === undefined) {
      process.env[key] = String(value);
    }
  }
}

module.exports = { loadSecrets, DEFAULT_SECRETS_FILE };
