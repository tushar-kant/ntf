import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { parseWithSchema } from "@/lib/validation";
import { AbuseReportModel } from "@/models/AbuseReport";
import { requireAdmin } from "@/services/auth.service";

const patchReportSchema = z.object({
  reportId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid reportId."),
  status: z.enum(["open", "reviewed", "resolved"]),
});

export async function GET() {
  try {
    await requireAdmin();
    await connectToDatabase();
    const reports = await AbuseReportModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return apiSuccess(
      {
        reports: reports.map((r) => ({
          id: r._id.toString(),
          domain: r.domain,
          reporterEmail: r.reporterEmail || "",
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
      },
      "Abuse reports retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const input = parseWithSchema(patchReportSchema, body);
    await connectToDatabase();
    await AbuseReportModel.updateOne(
      { _id: input.reportId },
      { $set: { status: input.status } }
    );
    return apiSuccess({ updated: true }, "Abuse report updated");
  } catch (error) {
    return handleApiError(error);
  }
}
