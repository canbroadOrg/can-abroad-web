import crypto from "node:crypto";

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };
const KEY_LENGTH = 64;

/**
 * Generates a unique cryptographic salt for an admin password.
 */
export function generatePasswordSalt() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Derives a scrypt password hash synchronously using a per-user random salt.
 */
export function hashPassword(password, salt) {
  const normalized = String(password);
  const derived = crypto.scryptSync(normalized, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return derived.toString("hex");
}

/**
 * Constant-time verification of a password against a stored hex scrypt hash and salt.
 */
export function verifyPassword(password, storedHashHex, salt) {
  if (!password || !storedHashHex || !salt) return false;
  try {
    const expectedBuf = Buffer.from(storedHashHex, "hex");
    const actualBuf = crypto.scryptSync(String(password), salt, KEY_LENGTH, SCRYPT_OPTIONS);
    if (expectedBuf.length !== actualBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

/**
 * Generates a cryptographically random opaque session token for cookies.
 */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Returns the SHA-256 hex digest of a session token for database storage.
 */
export function hashSessionToken(token) {
  return crypto.createHash("sha256").update(String(token), "utf8").digest("hex");
}
