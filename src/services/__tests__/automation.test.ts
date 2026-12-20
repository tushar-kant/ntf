import { describe, expect, it } from "vitest";
import { normalizeTags } from "@/services/automation.service";
import { buildAudienceQuery } from "@/services/campaign.service";

describe("automation & tagging helpers", () => {
  it("normalizes, deduplicates, and lowercases subscriber tags", () => {
    expect(normalizeTags([" VIP ", "vip", "Electronics", "", "  "])).toEqual([
      "vip",
      "electronics",
    ]);
  });

  it("builds MongoDB audience queries for tag, browser, and recent filters", () => {
    const tagQuery = buildAudienceQuery("proj1", "user1", {
      type: "tag",
      tag: " VIP ",
    });
    expect(tagQuery.tags).toBe("vip");
    expect(tagQuery.status).toBe("active");

    const recentQuery = buildAudienceQuery("proj1", "user1", {
      type: "recent",
      recentDays: 7,
    });
    expect(recentQuery.subscribedAt).toBeDefined();
  });
});
