import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import mongoose from "mongoose";
import { AlertCircle, CheckCircle2, Database, Globe, Send, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { connectToDatabase, getDatabaseStatus } from "@/lib/db";
import { CampaignModel } from "@/models/Campaign";
import { SubscriptionModel } from "@/models/Subscription";
import { getCurrentSession } from "@/services/auth.service";

async function DatabaseStatusBadge() {
  await connection();
  const dbStatus = await getDatabaseStatus();

  if (dbStatus.connected) {
    return (
      <Badge variant="success">
        <Database className="h-3.5 w-3.5" aria-hidden="true" />
        MongoDB Connected
      </Badge>
    );
  }

  if (dbStatus.configured) {
    return (
      <Badge variant="error">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        MongoDB Connection Failed
      </Badge>
    );
  }

  return (
    <Badge variant="warning">
      <Database className="h-3.5 w-3.5" aria-hidden="true" />
      MONGODB_URI Not Set
    </Badge>
  );
}

async function OverviewMetrics() {
  await connection();
  const session = await getCurrentSession();
  let activeSubscribers = 0;
  let campaignsSent = 0;
  let acceptedTotal = 0;
  let clickedTotal = 0;

  if (session) {
    try {
      await connectToDatabase();
      const userObjId = new mongoose.Types.ObjectId(session.userId);
      const [subsCount, campaignAgg] = await Promise.all([
        SubscriptionModel.countDocuments({
          userId: userObjId,
          status: "active",
        }),
        CampaignModel.aggregate<{
          _id: null;
          sentCount: number;
          accepted: number;
          clicked: number;
        }>([
          {
            $match: {
              userId: userObjId,
              status: { $in: ["completed", "sending", "failed"] },
            },
          },
          {
            $group: {
              _id: null,
              sentCount: { $sum: 1 },
              accepted: { $sum: "$stats.accepted" },
              clicked: { $sum: "$stats.clicked" },
            },
          },
        ]),
      ]);

      activeSubscribers = subsCount;
      campaignsSent = campaignAgg[0]?.sentCount ?? 0;
      acceptedTotal = campaignAgg[0]?.accepted ?? 0;
      clickedTotal = campaignAgg[0]?.clicked ?? 0;
    } catch {
      activeSubscribers = 0;
    }
  }

  const metrics = [
    {
      label: "Active Subscribers",
      value: activeSubscribers.toLocaleString("en-IN"),
      icon: Users,
    },
    {
      label: "Campaigns Sent",
      value: campaignsSent.toLocaleString("en-IN"),
      icon: Send,
    },
    {
      label: "Accepted by Push Service",
      value: acceptedTotal.toLocaleString("en-IN"),
      icon: CheckCircle2,
    },
    {
      label: "Tracked Clicks",
      value: clickedTotal.toLocaleString("en-IN"),
      icon: Globe,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <Card key={metric.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="font-medium text-slate-600">
                {metric.label}
              </CardDescription>
              <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{metric.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time account summary. Metrics reflect actual database records only.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <Badge variant="neutral">
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                Checking database...
              </Badge>
            }
          >
            <DatabaseStatusBadge />
          </Suspense>
        </div>
      </div>

      {/* Zero-fake-data metric cards */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <Card key={idx}>
                <CardContent className="py-6 text-sm text-slate-400">
                  Loading...
                </CardContent>
              </Card>
            ))}
          </div>
        }
      >
        <OverviewMetrics />
      </Suspense>

      {/* Empty / Setup Checklist State */}
      <Card>
        <CardHeader>
          <CardTitle>Getting started with NotifyBuff</CardTitle>
          <CardDescription>
            Complete these steps as each milestone comes online to send your first
            browser push notification.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-medium text-slate-900">
              Milestone 1 Foundation Shell Active
            </p>
            <p className="mt-1 text-slate-600">
              No websites or campaigns exist yet. Authentication and project creation
              are scheduled in Milestone 2 &amp; 3.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/websites"
              className={buttonClassName({ variant: "primary", size: "md" })}
            >
              View Websites
            </Link>
            <Link
              href="/docs"
              className={buttonClassName({ variant: "outline", size: "md" })}
            >
              Read Setup Guide
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
