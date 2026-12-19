import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "NotifyBuff terms of service and credit wallet billing terms.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Terms of Service</h1>
      <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>

      <div className="space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          By creating an account or integrating NotifyBuff on your website, you agree to
          comply with these Terms of Service and our Acceptable Use Policy.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">1. Domain Ownership</h2>
        <p>
          You may only register and send notifications for domains that you own or are
          explicitly authorized to operate. Domain verification is required prior to
          production sending.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">2. Delivery Best-Effort</h2>
        <p>
          Browser push services and subscriber device settings govern final notification
          delivery and display. NotifyBuff records push service acceptance truthfully and
          does not guarantee device display.
        </p>
        <h2 className="text-lg font-semibold text-slate-900">3. Credit Wallet</h2>
        <p>
          Monthly free credits renew on the 1st of each UTC month. Purchased credit packs do
          not expire across monthly resets. Credits are charged only for accepted
          deliveries.
        </p>
      </div>
    </div>
  );
}
