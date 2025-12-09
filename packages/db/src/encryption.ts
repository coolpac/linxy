import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit nonce recommended for GCM
const AUTH_TAG_LENGTH = 16; // 128-bit auth tag
const KEY_LENGTH = 32;

/**
 * Ensures we have a 32-byte encryption key from ENCRYPTION_KEY.
 * Throws an error early if the key is missing or invalid.
 */
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error("ENCRYPTION_KEY is not set");
  }

  const buffer = Buffer.from(key, key.length === KEY_LENGTH ? "utf8" : "hex");
  if (buffer.length !== KEY_LENGTH) {
    throw new Error("ENCRYPTION_KEY must be exactly 32 bytes");
  }
  return buffer;
}

/**
 * Encrypts a bot token using AES-256-GCM.
 * Returns base64-encoded string in the form of iv + ciphertext + authTag.
 */
export function encryptBotToken(token: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, ciphertext, authTag]).toString("base64");
}

/**
 * Decrypts a previously encrypted bot token.
 */
export function decryptBotToken(encrypted: string): string {
  const key = getEncryptionKey();
  const buffer = Buffer.from(encrypted, "base64");

  const iv = buffer.subarray(0, IV_LENGTH);
  const authTag = buffer.subarray(buffer.length - AUTH_TAG_LENGTH);
  const ciphertext = buffer.subarray(IV_LENGTH, buffer.length - AUTH_TAG_LENGTH);

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(authTag);

  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}

/**
 * Generates a cryptographically secure random secret for webhook verification.
 */
export function generateWebhookSecret(length = 32): string {
  return randomBytes(length).toString("hex");
}

/**
 * Constant-time string comparison to avoid timing attacks for secrets.
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) {
    return false;
  }
  return timingSafeEqual(aBuffer, bBuffer);
}



