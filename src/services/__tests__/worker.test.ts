import { describe, expect, it } from "vitest";
import {
  computeRetryDelayMs,
  normalizePushErrorCode,
} from "@/services/worker.service";

describe("worker.service helpers", () => {
  it("computes bounded exponential backoff for retries", () => {
    expect(computeRetryDelayMs(0)).toBe(15_000);
    expect(computeRetryDelayMs(1)).toBe(30_000);
    expect(computeRetryDelayMs(2)).toBe(60_000);
    expect(computeRetryDelayMs(10)).toBe(300_000);
  });

  it("normalizes push provider status codes without leaking endpoint URLs", () => {
    expect(normalizePushErrorCode(410)).toBe("PUSH_GONE");
    expect(normalizePushErrorCode(404)).toBe("PUSH_NOT_FOUND");
    expect(normalizePushErrorCode(429)).toBe("PUSH_RATE_LIMITED");
    expect(normalizePushErrorCode(503)).toBe("PUSH_PROVIDER_ERROR");
    expect(normalizePushErrorCode(400)).toBe("PUSH_REJECTED");
    expect(normalizePushErrorCode(undefined)).toBe("PUSH_SEND_FAILED");
  });
});
