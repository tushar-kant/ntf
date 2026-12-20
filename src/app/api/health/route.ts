import { apiSuccess } from "@/lib/api-response";
import { getDatabaseStatus } from "@/lib/db";
import { JobModel } from "@/models/Job";

export async function GET() {
  const db = await getDatabaseStatus();
  let queue: { pending: number; processing: number; failed: number } | undefined;

  if (db.connected) {
    try {
      const [pending, processing, failed] = await Promise.all([
        JobModel.countDocuments({ status: "pending" }),
        JobModel.countDocuments({ status: "processing" }),
        JobModel.countDocuments({ status: "failed" }),
      ]);
      queue = { pending, processing, failed };
    } catch {
      queue = undefined;
    }
  }

  return apiSuccess(
    {
      status: "ok",
      service: "notifybuff",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        configured: db.configured,
        connected: db.connected,
      },
      ...(queue ? { queue } : {}),
    },
    "Health check completed"
  );
}
