import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
          <div className="md:col-span-2">
            <BrandLogo href="/" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Connect your website. Build your audience. Send updates. Privacy-conscious
              Web Push infrastructure built on open standards.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Solutions
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/web-push-for-nextjs" className="hover:text-slate-900">
                  Next.js Push
                </Link>
              </li>
              <li>
                <Link href="/web-push-for-wordpress" className="hover:text-slate-900">
                  WordPress Push
                </Link>
              </li>
              <li>
                <Link href="/web-push-for-ecommerce" className="hover:text-slate-900">
                  E-commerce Alerts
                </Link>
              </li>
              <li>
                <Link href="/web-push-vs-email" className="hover:text-slate-900">
                  Web Push vs Email
                </Link>
              </li>
              <li>
                <Link href="/free-web-push-notification-demo" className="hover:text-slate-900">
                  Free Live Demo
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/pricing" className="hover:text-slate-900">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/docs" className="hover:text-slate-900">
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-slate-900">
                  Guides &amp; Templates
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-slate-900">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/privacy" className="hover:text-slate-900">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-slate-900">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/acceptable-use" className="hover:text-slate-900">
                  Acceptable Use
                </Link>
              </li>
              <li>
                <Link href="/report-abuse" className="hover:text-slate-900">
                  Report Abuse
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; 2026 NotifyBuff. All rights reserved.</p>
          <p>
            Web Push delivery depends on browser push services and subscriber device settings.
          </p>
        </div>
      </div>
    </footer>
  );
}
