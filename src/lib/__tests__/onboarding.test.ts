import { describe, expect, it } from "vitest";
import {
  getFrameworkInstructions,
  parseWebsiteInput,
} from "@/lib/onboarding";

describe("onboarding helpers", () => {
  it("parses HTTPS URLs and bare domains accurately", () => {
    const httpsSite = parseWebsiteInput("https://Shop.Example.com/landing");
    expect(httpsSite.valid).toBe(true);
    expect(httpsSite.domain).toBe("shop.example.com");
    expect(httpsSite.isHttps).toBe(true);
    expect(httpsSite.isLocalhost).toBe(false);

    const bareSite = parseWebsiteInput("myblog.in");
    expect(bareSite.valid).toBe(true);
    expect(bareSite.domain).toBe("myblog.in");
    expect(bareSite.isHttps).toBe(true);
  });

  it("flags non-HTTPS production URLs and allows localhost", () => {
    const httpSite = parseWebsiteInput("http://example.com");
    expect(httpSite.valid).toBe(true);
    expect(httpSite.isHttps).toBe(false);
    expect(httpSite.warning).toMatch(/HTTPS/i);

    const localSite = parseWebsiteInput("http://localhost:3000");
    expect(localSite.valid).toBe(true);
    expect(localSite.isLocalhost).toBe(true);
    expect(localSite.warning).toBeUndefined();
  });

  it("generates framework-specific snippets containing publicProjectId", () => {
    const nextSnippet = getFrameworkInstructions(
      "nextjs",
      "https://notifybuff.com",
      "nb_abc123"
    );
    expect(nextSnippet.codeSnippet).toContain("nb_abc123");
    expect(nextSnippet.codeSnippet).toContain("https://notifybuff.com/sdk.js");

    const wpSnippet = getFrameworkInstructions(
      "wordpress",
      "https://notifybuff.com",
      "nb_wp456"
    );
    expect(wpSnippet.codeSnippet).toContain("nb_wp456");
  });
});
