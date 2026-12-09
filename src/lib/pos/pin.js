import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

const HASH_SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export async function hashPosPin(pin) {
  const salt = randomBytes(SALT_BYTES);
  const derived = await scrypt(pin, salt, KEY_BYTES);

  return `${HASH_SCHEME}$${salt.toString("hex")}$${Buffer.from(derived).toString("hex")}`;
}

export async function verifyPosPin(pin, storedHash) {
  if (typeof pin !== "string" || typeof storedHash !== "string") return false;

  const [scheme, saltHex, hashHex] = storedHash.split("$");

  if (scheme !== HASH_SCHEME || !saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");

  if (salt.length === 0 || expected.length === 0) return false;

  const derived = Buffer.from(await scrypt(pin, salt, expected.length));

  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  );
}
