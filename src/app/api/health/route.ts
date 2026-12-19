import { apiSuccess } from "@/lib/api-response";
import { getDatabaseStatus } from "@/lib/db";

export async function GET() {
  const db = await getDatabaseStatus();

  return apiSuccess(
    {
      status: "ok",
      service: "notifybuff",
      timestamp: new Date().toISOString(),
      database: {
        configured: db.configured,
        connected: db.connected,
      },
    },
    "Health check completed"
  );
}
