import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from "@/services/auth.service";

describe("auth.service", () => {
  it("hashes and verifies passwords securely", async () => {
    const hash = await hashPassword("MySecretPass123!");
    expect(hash).not.toBe("MySecretPass123!");
    expect(await verifyPassword("MySecretPass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await createSessionToken({
      userId: "507f1f77bcf86cd799439011",
      email: "owner@example.com",
      role: "user",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual({
      userId: "507f1f77bcf86cd799439011",
      email: "owner@example.com",
      role: "user",
    });
  });

  it("returns null for tampered or invalid tokens", async () => {
    expect(await verifySessionToken("invalid.token.value")).toBeNull();
  });
});
