import { describe, expect, it } from "vitest";
import {
  computeAdaptivePauseMs,
  isInsideQuietHours,
} from "@/lib/dispatch-helpers";

describe("dispatch-helpers", () => {
  it("computes bounded adaptive pauses for 429 rate limits", () => {
    expect(computeAdaptivePauseMs(0)).toBe(0);
    expect(computeAdaptivePauseMs(1)).toBe(250);
    expect(computeAdaptivePauseMs(2)).toBe(500);
    expect(computeAdaptivePauseMs(10)).toBe(4000);
  });

  it("evaluates overnight and daytime quiet hours safely", () => {
    // 2026-12-20T18:00:00Z is 23:30 in Asia/Kolkata (+05:30)
    const lateNightUtc = new Date("2026-12-20T18:00:00Z");
    expect(
      isInsideQuietHours(
        "Asia/Kolkata",
        { enabled: true, startHour: 22, endHour: 8 },
        lateNightUtc
      )
    ).toBe(true);

    // 2026-12-20T06:00:00Z is 11:30 in Asia/Kolkata
    const daytimeUtc = new Date("2026-12-20T06:00:00Z");
    expect(
      isInsideQuietHours(
        "Asia/Kolkata",
        { enabled: true, startHour: 22, endHour: 8 },
        daytimeUtc
      )
    ).toBe(false);

    // Invalid timezone should never throw
    expect(
      isInsideQuietHours(
        "Invalid/Zone",
        { enabled: true, startHour: 22, endHour: 8 },
        lateNightUtc
      )
    ).toBe(false);
  });
});
