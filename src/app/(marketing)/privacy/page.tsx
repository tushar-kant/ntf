import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "NotifyBuff privacy and subscriber data retention policy.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>

      <div className="space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          NotifyBuff processes only the minimum data required to deliver browser push
          notifications and manage customer accounts.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">1. Subscriber Data</h2>
        <p>
          For website visitors who explicitly opt in, NotifyBuff stores the browser-issued
          push subscription endpoint, cryptographic keys (p256dh and auth), origin, and
          basic browser family. We do not fingerprint visitors or sell subscriber data.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">2. Unsubscribe &amp; Removal</h2>
        <p>
          Visitors can revoke notification permission in browser settings or unsubscribe via
          the customer website&apos;s SDK. Expired subscriptions (HTTP 404/410) are
          automatically marked inactive.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">3. Account Deletion</h2>
        <p>
          Customer accounts and their associated website projects, subscriptions, and
          campaigns are strictly isolated per tenant and can be deleted upon request.
        </p>
      </div>
    </div>
  );
}
