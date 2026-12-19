import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Globe, Users } from "lucide-react";
import { RunWorkerButton } from "@/components/admin/run-worker-button";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { connectToDatabase } from "@/lib/db";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";
import { UserModel } from "@/models/User";
import { requireAdmin } from "@/services/auth.service";

async function AdminOverviewStats() {
  await connection();
  await requireAdmin();
  await connectToDatabase();

  const [userCount, projectCount, activeSubCount] = await Promise.all([
    UserModel.countDocuments({}),
    ProjectModel.countDocuments({}),
    SubscriptionModel.countDocuments({ status: "active" }),
  ]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Total Users</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-slate-900">
            {userCount.toLocaleString("en-IN")}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Website Projects</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-slate-900">
            {projectCount.toLocaleString("en-IN")}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Active Push Subscriptions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-slate-900">
            {activeSubCount.toLocaleString("en-IN")}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Platform Admin Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage customer accounts, credit balances, and website projects across NotifyBuff.
        </p>
        <div className="mt-3">
          <RunWorkerButton />
        </div>
      </div>

      <Suspense
        fallback={
          <div className="text-sm text-slate-500">Loading platform metrics...</div>
        }
      >
        <AdminOverviewStats />
      </Suspense>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              User &amp; Credit Management
            </CardTitle>
            <CardDescription>
              View accounts, grant or deduct credits, suspend accounts, and manage admin roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/users"
              className={buttonClassName({ variant: "primary", size: "md" })}
            >
              Manage Users
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              Website Projects
            </CardTitle>
            <CardDescription>
              Inspect verified domains and pause or reactivate projects for abuse control.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/projects"
              className={buttonClassName({ variant: "outline", size: "md" })}
            >
              Manage Websites
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
