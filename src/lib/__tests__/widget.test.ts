import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPT_IN_WIDGET,
  generateWordPressPluginPhp,
  sanitizeHexColor,
} from "@/lib/widget-helpers";

describe("widget-helpers", () => {
  it("sanitizes hex colors and falls back to default", () => {
    expect(sanitizeHexColor("#10b981")).toBe("#10b981");
    expect(sanitizeHexColor("invalid-color")).toBe(
      DEFAULT_OPT_IN_WIDGET.accentColor
    );
  });

  it("includes default repromptHours in DEFAULT_OPT_IN_WIDGET", () => {
    expect(DEFAULT_OPT_IN_WIDGET.repromptHours).toBe(24);
  });

  it("generates a 1-file WordPress plugin serving SW and SDK", () => {
    const php = generateWordPressPluginPhp("https://notifybuff.com/", "nb_wp123");
    expect(php).toContain("Plugin Name: NotifyBuff Web Push");
    expect(php).toContain("/notifybuff-sw.js");
    expect(php).toContain('data-project-id="nb_wp123"');
  });
});
