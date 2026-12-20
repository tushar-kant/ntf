import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { updateProjectOnboarding } from "@/services/onboarding.service";

const onboardingUpdateSchema = z.object({
  framework: z
    .enum(["nextjs", "react", "vue", "wordpress", "php", "shopify", "html", "other"])
    .optional(),
  currentStep: z.number().int().min(1).max(6).optional(),
  markStepComplete: z.number().int().min(1).max(6).optional(),
  completed: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const body = await req.json();
    const input = parseWithSchema(onboardingUpdateSchema, body);
    const onboarding = await updateProjectOnboarding(user.userId, projectId, input);
    return apiSuccess({ onboarding }, "Onboarding progress saved");
  } catch (error) {
    return handleApiError(error);
  }
}
