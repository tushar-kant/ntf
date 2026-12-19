import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { loginUser } from "@/services/auth.service";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(req: Request) {
  try {
    enforceRateLimit(`auth-login:${getClientIp(req)}`, {
      limit: 20,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(loginSchema, body);
    const user = await loginUser(input);
    return apiSuccess({ user }, "Signed in successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
