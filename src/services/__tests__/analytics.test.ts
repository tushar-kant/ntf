import { describe, expect, it } from "vitest";
import { calculateAcceptedCtrPercent } from "@/services/analytics.service";

describe("analytics.service helpers", () => {
  it("computes accepted-to-click rate honestly and handles zero denominators", () => {
    expect(calculateAcceptedCtrPercent(0, 0)).toBe(0);
    expect(calculateAcceptedCtrPercent(5, 0)).toBe(0);
    expect(calculateAcceptedCtrPercent(25, 100)).toBe(25);
    expect(calculateAcceptedCtrPercent(1, 3)).toBe(33.33);
  });
});
