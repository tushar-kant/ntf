import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

describe("AES-256-GCM secret encryption", () => {
  it("encrypts and decrypts VAPID private keys round-trip", () => {
    const samplePrivateKey = "sample-vapid-private-key-base64url-123456";
    const encrypted = encryptSecret(samplePrivateKey);

    expect(encrypted).not.toContain(samplePrivateKey);
    expect(encrypted.split(".")).toHaveLength(3);
    expect(decryptSecret(encrypted)).toBe(samplePrivateKey);
  });

  it("rejects malformed encrypted payloads", () => {
    expect(() => decryptSecret("not-a-valid-payload")).toThrow();
  });
});
