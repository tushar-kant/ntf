import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { createCreditPackOrder } from "@/services/payment.service";

const createOrderSchema = z.object({
  packId: z.string().trim().min(1, "Credit pack is required."),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { packId } = parseWithSchema(createOrderSchema, body);
    const result = await createCreditPackOrder(user.userId, packId);
    return apiSuccess(result, "Payment order created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
