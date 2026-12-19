import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import {
  isValidDestinationUrl,
  normalizeDomain,
  parseWithSchema,
} from "@/lib/validation";

describe("normalizeDomain", () => {
  it("normalizes uppercase URLs with paths and ports to a bare hostname", () => {
    expect(normalizeDomain("HTTPS://Blog.Example.COM:8443/posts?a=1")).toBe(
      "blog.example.com"
    );
  });

  it("normalizes bare hostnames with trailing dots", () => {
    expect(normalizeDomain("  example.com.  ")).toBe("example.com");
  });

  it("rejects empty or invalid domains", () => {
    expect(() => normalizeDomain("")).toThrow(AppError);
    expect(() => normalizeDomain("not a domain")).toThrow(AppError);
    expect(() => normalizeDomain("localhost")).toThrow(AppError);
  });

  it("allows localhost only when explicitly enabled", () => {
    expect(normalizeDomain("http://localhost:3000", { allowLocalhost: true })).toBe(
      "localhost"
    );
  });
});

describe("isValidDestinationUrl", () => {
  it("accepts https URLs", () => {
    expect(isValidDestinationUrl("https://example.com/updates")).toBe(true);
  });

  it("rejects http URLs unless allowLocalhost is true for localhost", () => {
    expect(isValidDestinationUrl("http://example.com/updates")).toBe(false);
    expect(isValidDestinationUrl("http://localhost:3000/test")).toBe(false);
    expect(
      isValidDestinationUrl("http://localhost:3000/test", { allowLocalhost: true })
    ).toBe(true);
  });

  it("rejects javascript: and malformed URLs", () => {
    expect(isValidDestinationUrl("javascript:alert(1)")).toBe(false);
    expect(isValidDestinationUrl("not-a-url")).toBe(false);
  });
});

describe("parseWithSchema", () => {
  const schema = z.object({ name: z.string().min(2, "Name is too short.") });

  it("returns parsed data when valid", () => {
    expect(parseWithSchema(schema, { name: "NotifyBuff" })).toEqual({
      name: "NotifyBuff",
    });
  });

  it("throws AppError with first validation message when invalid", () => {
    expect(() => parseWithSchema(schema, { name: "A" })).toThrowError(
      "Name is too short."
    );
  });
});
