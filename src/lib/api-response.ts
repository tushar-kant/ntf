import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, ErrorCodes, type ErrorCode } from "@/lib/errors";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types";

/**
 * Builds a standardized JSON success response.
 */
export function apiSuccess<T>(
  data: T,
  message = "Operation completed",
  status = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
    },
    { status }
  );
}

/**
 * Builds a standardized JSON error response without exposing internal details.
 */
export function apiError(
  code: ErrorCode,
  message: string,
  status = 400
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
      },
    },
    { status }
  );
}

/**
 * Maps known application and validation errors into safe HTTP responses.
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const message = firstIssue?.message || "Please check the submitted information.";
    return apiError(ErrorCodes.VALIDATION_ERROR, message, 400);
  }

  console.error("[API_ERROR]", error instanceof Error ? error.message : "Unknown error");
  return apiError(
    ErrorCodes.INTERNAL_ERROR,
    "An unexpected error occurred. Please try again.",
    500
  );
}
