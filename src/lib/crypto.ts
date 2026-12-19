import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";

function getEncryptionKeyBytes(): Buffer {
  const { DATA_ENCRYPTION_KEY, NODE_ENV } = getServerEnv();

  if (!DATA_ENCRYPTION_KEY) {
    if (NODE_ENV === "production") {
      throw new AppError(
        ErrorCodes.INTERNAL_ERROR,
        "Data encryption key is not configured.",
        500
      );
    }
    return crypto
      .createHash("sha256")
      .update("notifybuff-dev-insecure-encryption-key")
      .digest();
  }

  const base64Bytes = Buffer.from(DATA_ENCRYPTION_KEY, "base64");
  if (base64Bytes.length === 32) {
    return base64Bytes;
  }

  const hexBytes = Buffer.from(DATA_ENCRYPTION_KEY, "hex");
  if (hexBytes.length === 32) {
    return hexBytes;
  }

  return crypto.createHash("sha256").update(DATA_ENCRYPTION_KEY).digest();
}

/**
 * Encrypts sensitive string secrets (such as project VAPID private keys)
 * using AES-256-GCM before persisting to MongoDB.
 */
export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKeyBytes();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64")}.${authTag.toString("base64")}.${encrypted.toString("base64")}`;
}

/**
 * Decrypts an AES-256-GCM secret payload produced by `encryptSecret`.
 */
export function decryptSecret(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new AppError(ErrorCodes.INTERNAL_ERROR, "Invalid encrypted secret format.", 500);
  }

  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKeyBytes();
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const encrypted = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}
