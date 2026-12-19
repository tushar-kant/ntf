import { describe, expect, it } from "vitest";
import {
  detectBrowserName,
  hashEndpoint,
  isOriginAllowedForDomain,
} from "@/services/subscription.service";

describe("subscription.service helpers", () => {
  it("validates exact and www origins while rejecting arbitrary subdomains or HTTP", () => {
    expect(isOriginAllowedForDomain("https://example.com", "example.com", false)).toBe(
      true
    );
    expect(
      isOriginAllowedForDomain("https://www.example.com", "example.com", false)
    ).toBe(true);
    expect(
      isOriginAllowedForDomain("https://evil.example.com", "example.com", false)
    ).toBe(false);
    expect(isOriginAllowedForDomain("http://example.com", "example.com", false)).toBe(
      false
    );
    expect(isOriginAllowedForDomain("http://localhost:3000", "localhost", true)).toBe(
      true
    );
  });

  it("hashes endpoints deterministically for per-project deduplication", () => {
    const a = hashEndpoint("https://fcm.googleapis.com/fcm/send/abc");
    const b = hashEndpoint("https://fcm.googleapis.com/fcm/send/abc");
    const c = hashEndpoint("https://fcm.googleapis.com/fcm/send/xyz");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });

  it("detects browser family from user-agent without fingerprinting", () => {
    expect(detectBrowserName("Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36")).toBe(
      "Chrome"
    );
    expect(detectBrowserName("Mozilla/5.0 Chrome/131.0.0.0 Edg/131.0.0.0")).toBe(
      "Edge"
    );
    expect(detectBrowserName("Mozilla/5.0 Firefox/133.0")).toBe("Firefox");
    expect(detectBrowserName(undefined)).toBe("Unknown");
  });
});
