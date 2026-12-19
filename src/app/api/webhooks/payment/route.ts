import { NextRequest } from "next/server";
import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { ErrorCodes } from "@/lib/errors";
import { processPaymentWebhook } from "@/services/payment.service";

export async function POST(req: NextRequest) {
  try {
    const secret = req.nextUrl.searchParams.get("secret");
    let body: { order_id?: string } = {};

    try {
      body = (await req.json()) as { order_id?: string };
    } catch {
      return apiError(ErrorCodes.VALIDATION_ERROR, "Invalid JSON payload.", 400);
    }

    if (!body.order_id || typeof body.order_id !== "string") {
      return apiError(ErrorCodes.VALIDATION_ERROR, "Missing order_id.", 400);
    }

    const result = await processPaymentWebhook({
      orderId: body.order_id,
      webhookSecret: secret,
    });

    return apiSuccess(result, "Webhook processed");
  } catch (error) {
    return handleApiError(error);
  }
}
