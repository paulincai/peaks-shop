import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.argv[2] || ".env");
const secret = randomBytes(32).toString("base64url");

if (!existsSync(envPath)) {
  writeFileSync(envPath, `AUTH_SECRET=${secret}\n`);
  console.log(
    `Created ${envPath} with a new AUTH_SECRET (${secret.length} chars).`,
  );
  process.exit(0);
}

const contents = readFileSync(envPath, "utf8");
const line = `AUTH_SECRET=${secret}`;
const pattern = /^AUTH_SECRET=.*$/m;

if (pattern.test(contents)) {
  writeFileSync(envPath, contents.replace(pattern, line));
} else {
  const separator =
    contents.length === 0 || contents.endsWith("\n") ? "" : "\n";
  writeFileSync(envPath, `${contents}${separator}${line}\n`);
}

console.log(
  `Updated ${envPath} with a new AUTH_SECRET (${secret.length} chars).`,
);
