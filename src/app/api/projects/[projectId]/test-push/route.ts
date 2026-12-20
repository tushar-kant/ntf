import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { sendFreeTestPush } from "@/services/onboarding.service";

const testPushSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  body: z.string().trim().min(1).max(240).optional(),
  destinationUrl: safeUrlSchema.optional(),
  subscription: z
    .object({
      endpoint: z.string().url(),
      keys: z.object({
        p256dh: z.string().min(1),
        auth: z.string().min(1),
      }),
    })
    .optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    enforceRateLimit(`test-push:${user.userId}`, {
      limit: 10,
      windowMs: 60_000,
    });
    const { projectId } = await context.params;
    const raw = await req.text();
    const parsedBody = raw ? (JSON.parse(raw) as unknown) : {};
    const input = parseWithSchema(testPushSchema, parsedBody);
    const result = await sendFreeTestPush(user.userId, projectId, input);
    return apiSuccess(result, "Test notification sent (0 credits used)");
  } catch (error) {
    return handleApiError(error);
  }
}
