import { apiSuccess, handleApiError } from "@/lib/api-response";
import { getCurrentSession } from "@/services/auth.service";
import { getWalletSummary } from "@/services/wallet.service";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return apiSuccess({ authenticated: false, user: null, wallet: null }, "No active session");
    }

    const wallet = await getWalletSummary(session.userId);
    return apiSuccess(
      {
        authenticated: true,
        user: session,
        wallet: {
          freeCredits: wallet.freeCredits,
          paidCredits: wallet.paidCredits,
          totalCredits: wallet.totalCredits,
        },
      },
      "Session retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
