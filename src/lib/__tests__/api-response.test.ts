import { describe, expect, it } from "vitest";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { AppError, ErrorCodes } from "@/lib/errors";

describe("apiSuccess", () => {
  it("returns standard success envelope", async () => {
    const res = apiSuccess({ id: "123" }, "Created", 201);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      data: { id: "123" },
      message: "Created",
    });
  });
});

describe("handleApiError", () => {
  it("formats AppError without leaking internals", async () => {
    const res = handleApiError(
      new AppError(ErrorCodes.FORBIDDEN, "Access denied.", 403)
    );
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Access denied.",
      },
    });
  });

  it("formats ZodError as VALIDATION_ERROR", async () => {
    const schema = z.object({ email: z.string().email("Invalid email.") });
    const parsed = schema.safeParse({ email: "bad" });
    if (parsed.success) {
      throw new Error("Expected failure");
    }

    const res = handleApiError(parsed.error);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid email.",
      },
    });
  });

  it("masks unknown errors as INTERNAL_ERROR", async () => {
    const res = handleApiError(new Error("mongodb://user:secret@host/db"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred. Please try again.",
      },
    });
  });
});
