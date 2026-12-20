import { describe, expect, it } from "vitest";
import {
  computeCreditForecast,
  detectDeviceType,
  explainDeliveryFailure,
  generateRecommendations,
} from "@/lib/analytics-helpers";

describe("analytics-helpers", () => {
  it("detects device types from user agents", () => {
    expect(
      detectDeviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148")
    ).toBe("Mobile");
    expect(
      detectDeviceType("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")
    ).toBe("Tablet");
    expect(
      detectDeviceType("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
    ).toBe("Desktop");
    expect(detectDeviceType(undefined)).toBe("Unknown");
  });

  it("maps push error codes to human-readable explanations", () => {
    const gone = explainDeliveryFailure("PUSH_GONE");
    expect(gone.title).toContain("410");
    expect(gone.explanation).toMatch(/refund/i);

    const rate = explainDeliveryFailure("PUSH_RATE_LIMITED");
    expect(rate.title).toContain("429");
  });

  it("computes credit usage forecast accurately", () => {
    const forecast = computeCreditForecast({
      totalCredits: 1000,
      activeSubscribers: 250,
      creditsUsedLast30Days: 600,
    });
    expect(forecast.estimatedFullSendsRemaining).toBe(4);
    expect(forecast.avgDailyBurn).toBe(20);
    expect(forecast.estimatedDaysRemaining).toBe(50);
  });

  it("generates actionable recommendations from real campaign state", () => {
    const recs = generateRecommendations({
      hasProjects: true,
      activeSubscribers: 100,
      totalCredits: 50,
      lastCampaign: {
        id: "c1",
        projectId: "p1",
        name: "Flash Sale",
        totalTargeted: 100,
        accepted: 80,
        failed: 5,
        expired: 15,
        clicked: 4,
      },
    });
    expect(recs.some((r) => r.id === "review-last-delivery")).toBe(true);
    expect(recs.some((r) => r.id === "low-credits")).toBe(true);
  });
});
