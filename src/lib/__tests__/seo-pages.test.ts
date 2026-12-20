import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_TEMPLATES,
  SEO_LANDING_PAGES,
  TROUBLESHOOTING_GUIDES,
  getSeoPageBySlug,
} from "@/lib/seo-pages";

describe("seo-pages", () => {
  it("defines unique use-case landing pages with steps, limitations, and FAQs", () => {
    const slugs = SEO_LANDING_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("web-push-for-nextjs");
    expect(slugs).toContain("web-push-vs-email");

    for (const page of SEO_LANDING_PAGES) {
      expect(page.steps.length).toBeGreaterThan(0);
      expect(page.limitations.length).toBeGreaterThan(0);
      expect(page.faqs.length).toBeGreaterThan(0);
      expect(getSeoPageBySlug(page.slug)?.title).toBe(page.title);
    }
  });

  it("provides campaign templates and troubleshooting guides", () => {
    expect(CAMPAIGN_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    expect(TROUBLESHOOTING_GUIDES.length).toBeGreaterThanOrEqual(4);
  });
});
