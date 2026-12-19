import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Acceptable Use Policy",
  description: "NotifyBuff anti-spam and acceptable use policy.",
};

export default function AcceptableUsePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Acceptable Use Policy
      </h1>
      <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>

      <div className="space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          NotifyBuff prohibits spam, deceptive opt-in flows, phishing, malware, and
          unsolicited notifications.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Visitors must opt in through an explicit, clear user action.</li>
          <li>Destination URLs must accurately represent the notification content.</li>
          <li>
            Accounts or projects that generate repeated abuse reports or violate policy may
            be paused or suspended.
          </li>
        </ul>
        <p>
          To report abuse on a website using NotifyBuff, visit our{" "}
          <Link href="/report-abuse" className="font-medium text-indigo-600 hover:underline">
            Report Abuse
          </Link>{" "}
          page.
        </p>
      </div>
    </div>
  );
}
