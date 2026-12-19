import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { AbuseReportModel } from "@/models/AbuseReport";

const reportSchema = z.object({
  domain: z.string().trim().min(3, "Domain is required.").max(253),
  reporterEmail: z
    .string()
    .trim()
    .email("Enter a valid email.")
    .optional()
    .or(z.literal("")),
  reason: z.string().trim().min(3, "Reason is required.").max(120),
  details: z.string().trim().min(10, "Please provide at least 10 characters of detail.").max(1500),
});

export async function POST(req: Request) {
  try {
    enforceRateLimit(`abuse-report:${getClientIp(req)}`, {
      limit: 5,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(reportSchema, body);
    await connectToDatabase();
    const report = await AbuseReportModel.create({
      domain: input.domain,
      reporterEmail: input.reporterEmail || undefined,
      reason: input.reason,
      details: input.details,
      status: "open",
    });

    return apiSuccess(
      { reportId: report._id.toString() },
      "Abuse report submitted",
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
