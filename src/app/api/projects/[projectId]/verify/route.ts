import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { verifyProjectDomain } from "@/services/project.service";

const verifySchema = z.object({
  method: z.enum(["dns", "file"]).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const raw = await req.text();
    const body = raw ? (JSON.parse(raw) as unknown) : {};
    const { method } = parseWithSchema(verifySchema, body);
    const result = await verifyProjectDomain(user.userId, projectId, method);
    return apiSuccess(
      result,
      result.verified ? "Domain verified successfully" : "Domain verification failed"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
