import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { estimateCampaignAudience } from "@/services/campaign.service";

export async function GET(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const { searchParams } = new URL(req.url);
    const typeParam = searchParams.get("audienceType");
    const browser = searchParams.get("browser") ?? undefined;
    const tag = searchParams.get("tag") ?? undefined;
    const recentDaysRaw = Number(searchParams.get("recentDays") ?? "7");

    const audience =
      typeParam === "browser" && browser
        ? { type: "browser" as const, browser }
        : typeParam === "recent"
          ? {
              type: "recent" as const,
              recentDays: Number.isFinite(recentDaysRaw) && recentDaysRaw > 0 ? recentDaysRaw : 7,
            }
          : typeParam === "tag" && tag
            ? { type: "tag" as const, tag }
            : { type: "all" as const };

    const estimate = await estimateCampaignAudience(user.userId, projectId, audience);
    return apiSuccess({ estimate }, "Audience and credit estimate calculated");
  } catch (error) {
    return handleApiError(error);
  }
}
