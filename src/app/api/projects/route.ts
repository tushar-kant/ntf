import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import { createProjectForUser, listProjectsForUser } from "@/services/project.service";

const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Website name must be at least 2 characters.")
    .max(80, "Website name cannot exceed 80 characters."),
  domain: z.string().trim().min(3, "Domain is required."),
  verificationMethod: z.enum(["dns", "file"]).optional(),
  framework: z
    .enum(["nextjs", "react", "vue", "wordpress", "php", "shopify", "html", "other"])
    .optional(),
});

export async function GET() {
  try {
    const user = await requireAuth();
    const projects = await listProjectsForUser(user.userId);
    return apiSuccess({ projects }, "Projects retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const input = parseWithSchema(createProjectSchema, body);
    const created = await createProjectForUser(user.userId, input);
    return apiSuccess(created, "Website project created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
