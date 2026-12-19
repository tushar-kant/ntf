import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { parseWithSchema } from "@/lib/validation";
import { UserModel } from "@/models/User";
import { requireAdmin } from "@/services/auth.service";
import { adminAdjustCredits } from "@/services/wallet.service";

const patchUserSchema = z.object({
  userId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid userId."),
  status: z.enum(["active", "suspended"]).optional(),
  role: z.enum(["user", "admin"]).optional(),
  creditDelta: z.number().int().min(-100000).max(100000).optional(),
  reason: z.string().trim().max(200).optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    await connectToDatabase();
    const users = await UserModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return apiSuccess(
      {
        users: users.map((u) => ({
          id: u._id.toString(),
          name: u.name,
          email: u.email,
          phone: u.phone || "",
          role: u.role,
          status: u.status,
          freeCredits: u.freeCredits ?? 0,
          paidCredits: u.paidCredits ?? 0,
          createdAt: u.createdAt.toISOString(),
        })),
      },
      "Admin users retrieved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const input = parseWithSchema(patchUserSchema, body);

    await connectToDatabase();
    if (input.status !== undefined || input.role !== undefined) {
      await UserModel.updateOne(
        { _id: input.userId },
        {
          $set: {
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.role !== undefined ? { role: input.role } : {}),
          },
        }
      );
    }

    if (input.creditDelta !== undefined && input.creditDelta !== 0) {
      await adminAdjustCredits({
        targetUserId: input.userId,
        adminUserId: admin.userId,
        deltaCredits: input.creditDelta,
        reason: input.reason || "Admin adjustment",
      });
    }

    return apiSuccess({ updated: true }, "User updated");
  } catch (error) {
    return handleApiError(error);
  }
}
