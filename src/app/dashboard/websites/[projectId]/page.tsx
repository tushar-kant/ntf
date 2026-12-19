import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BarChart3, CheckCircle2, Globe, KeyRound, Send, ShieldAlert, Users, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { connectToDatabase } from "@/lib/db";
import { SubscriptionModel } from "@/models/Subscription";
import { requireAuth } from "@/services/auth.service";
import { getProjectForUser } from "@/services/project.service";

async function ProjectOverviewContent({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  await connection();
  const { projectId } = await params;
  const user = await requireAuth();

  let project;
  try {
    project = await getProjectForUser(user.userId, projectId);
  } catch {
    notFound();
  }

  await connectToDatabase();
  const activeSubscribers = await SubscriptionModel.countDocuments({
    projectId: project.id,
    userId: user.userId,
    status: "active",
  });

  const isVerified = project.verificationStatus === "verified";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {project.name}
            </h1>
            <Badge variant={isVerified ? "success" : "warning"}>
              {project.verificationStatus}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {project.domain} &middot;{" "}
            <span className="font-mono text-xs">{project.publicProjectId}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/websites/${project.id}/subscribers`}
            className={buttonClassName({ variant: "outline", size: "md" })}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Subscribers
          </Link>
          <Link
            href={`/dashboard/websites/${project.id}/campaigns`}
            className={buttonClassName({ variant: "outline", size: "md" })}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Campaigns
          </Link>
          <Link
            href={`/dashboard/websites/${project.id}/analytics`}
            className={buttonClassName({ variant: "outline", size: "md" })}
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            Analytics
          </Link>
          <Link
            href={`/dashboard/websites/${project.id}/setup`}
            className={buttonClassName({ variant: "primary", size: "md" })}
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Setup &amp; Verify
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Domain Verification</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            {isVerified ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
            )}
            <span className="text-base font-semibold capitalize text-slate-900">
              {project.verificationStatus}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>VAPID Keys</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <span className="text-base font-semibold text-slate-900">
              {project.hasVapidKeys ? "Generated (Encrypted)" : "Pending"}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Subscribers</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-slate-400" aria-hidden="true" />
            <span className="text-base font-semibold text-slate-900">
              {activeSubscribers.toLocaleString("en-IN")}
            </span>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Public VAPID Key</CardTitle>
          <CardDescription>
            Used by the browser SDK to subscribe visitors. Private VAPID keys remain
            encrypted server-side.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="break-all rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
            {project.vapidPublicKey || "Not generated yet"}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl py-10 text-sm text-slate-500">
          Loading website project...
        </div>
      }
    >
      <ProjectOverviewContent params={params} />
    </Suspense>
  );
}
