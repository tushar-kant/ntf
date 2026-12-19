import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { loginWithGoogle } from "@/services/auth.service";

const googleAuthSchema = z.object({
  credential: z.string().min(10, "Missing Google credential."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{8,18}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = parseWithSchema(googleAuthSchema, body);
    const user = await loginWithGoogle({
      credential: input.credential,
      phone: input.phone || undefined,
    });
    return apiSuccess({ user }, "Signed in with Google");
  } catch (error) {
    return handleApiError(error);
  }
}
