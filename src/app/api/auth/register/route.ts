import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { registerUser } from "@/services/auth.service";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{8,18}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export async function POST(req: Request) {
  try {
    enforceRateLimit(`auth-register:${getClientIp(req)}`, {
      limit: 10,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(registerSchema, body);
    const user = await registerUser({
      ...input,
      phone: input.phone || undefined,
    });
    return apiSuccess({ user }, "Account created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
