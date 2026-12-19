import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { parseWithSchema } from "@/lib/validation";
import { ProjectModel } from "@/models/Project";
import { requireAdmin } from "@/services/auth.service";

const patchProjectSchema = z.object({
  projectId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid projectId."),
  status: z.enum(["active", "paused"]),
});

export async function GET() {
  try {
    await requireAdmin();
    await connectToDatabase();
    const projects = await ProjectModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return apiSuccess(
      {
        projects: projects.map((p) => ({
          id: p._id.toString(),
          userId: p.userId.toString(),
          name: p.name,
          domain: p.domain,
          publicProjectId: p.publicProjectId,
          verificationStatus: p.verification?.status || "pending",
          status: p.status,
          createdAt: p.createdAt.toISOString(),
        })),
      },
      "Admin projects retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const input = parseWithSchema(patchProjectSchema, body);
    await connectToDatabase();
    await ProjectModel.updateOne(
      { _id: input.projectId },
      { $set: { status: input.status } }
    );
    return apiSuccess({ updated: true }, "Project status updated");
  } catch (error) {
    return handleApiError(error);
  }
}
