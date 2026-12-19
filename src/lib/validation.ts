import { z } from "zod";
import { AppError, ErrorCodes } from "@/lib/errors";

const HOSTNAME_REGEX =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * Normalizes a domain or URL into a lowercase hostname without protocol, path, or port.
 * Allows "localhost" for local development when explicitly enabled.
 */
export function normalizeDomain(
  input: string,
  options: { allowLocalhost?: boolean } = {}
): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Domain is required.", 400);
  }

  const withProtocol =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Enter a valid domain name.", 400);
  }

  const hostname = parsed.hostname.replace(/\.+$/, "");

  if (options.allowLocalhost && hostname === "localhost") {
    return hostname;
  }

  if (!HOSTNAME_REGEX.test(hostname)) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Enter a valid domain name (for example, example.com).",
      400
    );
  }

  return hostname;
}

/**
 * Validates that a URL uses HTTPS, or HTTP/HTTPS on localhost during development.
 */
export function isValidDestinationUrl(
  value: string,
  options: { allowLocalhost?: boolean } = {}
): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:") {
      return true;
    }
    if (
      options.allowLocalhost &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid identifier format.");

export const safeUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL.")
  .refine(
    (val) =>
      isValidDestinationUrl(val, {
        allowLocalhost: process.env.NODE_ENV !== "production",
      }),
    "URL must use HTTPS (localhost HTTP is allowed in development)."
  );

/**
 * Validates unknown input against a Zod schema and throws a structured AppError on failure.
 */
export function parseWithSchema<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstMessage =
      result.error.issues[0]?.message || "Please check the submitted information.";
    throw new AppError(ErrorCodes.VALIDATION_ERROR, firstMessage, 400);
  }
  return result.data;
}
