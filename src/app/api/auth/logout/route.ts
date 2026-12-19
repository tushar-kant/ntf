import { apiSuccess, handleApiError } from "@/lib/api-response";
import { clearSessionCookie } from "@/services/auth.service";

export async function POST() {
  try {
    await clearSessionCookie();
    return apiSuccess({ signedOut: true }, "Signed out");
  } catch (error) {
    return handleApiError(error);
  }
}
