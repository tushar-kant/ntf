import { apiSuccess, handleApiError } from "@/lib/api-response";
import { CREDIT_PACKS, CREDIT_RATES, FREE_MONTHLY_CREDITS } from "@/lib/plans";
import { requireAuth } from "@/services/auth.service";
import { getWalletSummary } from "@/services/wallet.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const wallet = await getWalletSummary(user.userId);
    return apiSuccess(
      {
        wallet,
        packs: CREDIT_PACKS,
        rates: CREDIT_RATES,
        freeMonthlyAllowance: FREE_MONTHLY_CREDITS,
      },
      "Wallet retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
