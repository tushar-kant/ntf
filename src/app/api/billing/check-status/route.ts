import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { checkAndFinalizeOrderForUser } from "@/services/payment.service";

const checkStatusSchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required."),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { orderId } = parseWithSchema(checkStatusSchema, body);
    const result = await checkAndFinalizeOrderForUser(user.userId, orderId);
    return apiSuccess(result, "Order status checked");
  } catch (error) {
    return handleApiError(error);
  }
}
