import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { parseWithSchema } from "@/lib/validation";
import { UserModel } from "@/models/User";
import { requireAuth, updateUserProfile } from "@/services/auth.service";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{8,18}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
});

export async function GET() {
  try {
    const auth = await requireAuth();
    await connectToDatabase();
    const user = await UserModel.findById(auth.userId).lean();
    return apiSuccess(
      {
        profile: {
          id: auth.userId,
          name: user?.name ?? auth.name,
          email: auth.email,
          phone: user?.phone ?? "",
        },
      },
      "Profile retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAuth();
    const body = await req.json();
    const input = parseWithSchema(updateProfileSchema, body);
    const profile = await updateUserProfile(auth.userId, input);
    return apiSuccess({ profile }, "Profile updated");
  } catch (error) {
    return handleApiError(error);
  }
}
