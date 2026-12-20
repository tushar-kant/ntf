import { describe, expect, it } from "vitest";
import {
  getFrameworkSdkGuides,
  getIntegrationRecipes,
} from "@/lib/developer-guides";
import { signWebhookPayload } from "@/services/developer.service";

describe("developer-guides", () => {
  it("generates deterministic HMAC-SHA256 webhook signatures", () => {
    const sig1 = signWebhookPayload('{"event":"campaign.completed"}', "whsec_test");
    const sig2 = signWebhookPayload('{"event":"campaign.completed"}', "whsec_test");
    const sig3 = signWebhookPayload('{"event":"campaign.failed"}', "whsec_test");

    expect(sig1).toBe(sig2);
    expect(sig1).not.toBe(sig3);
    expect(sig1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("provides framework-specific SDK guides for all 6 targets", () => {
    const guides = getFrameworkSdkGuides("https://notifybuff.com", "nb_dev_123");
    expect(guides.map((g) => g.id)).toEqual([
      "nextjs",
      "react",
      "vue",
      "wordpress",
      "php",
      "vanilla",
    ]);
    for (const g of guides) {
      expect(g.code.length).toBeGreaterThan(20);
    }
  });

  it("provides e-commerce, blog, and SaaS integration recipes", () => {
    const recipes = getIntegrationRecipes("https://notifybuff.com", "nb_dev_123");
    expect(recipes.map((r) => r.id)).toEqual(["ecommerce", "blog", "saas"]);
    expect(recipes[0].code).toContain("verifyNotifyBuffWebhook");
  });
});
