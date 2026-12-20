# NotifyBuff Build Status

Last updated: 2026-12-20

## Current Status: Milestones 1–13 & 15–17 Complete (Production-Ready Push Platform)

### Completed Milestones
- **Milestone 1 — Project Foundation:** Next.js 16 App Router + TypeScript + Tailwind CSS v4, live MongoDB Atlas (`notifybuff`), Zod env/validation, error envelope, marketing & dashboard shells.
- **Milestone 2 — Authentication, Tenant Model & Credit Wallet:** Email/password + Google OAuth + phone number auth, HTTP-only JWT sessions, Universal Credit Wallet (500 free monthly credits renewed 1st of UTC month + non-expiring INR packs), UPI payment gateway integration (`PAYMENT_URL` + `PAYMENT_API_SCT` + webhook), tenant-isolated Project CRUD.
- **Milestone 3 — Website Verification & VAPID Setup:** Per-project VAPID key pairs (AES-256-GCM encrypted at rest), DNS TXT / `.well-known/notifybuff-verify.txt` / dev `localhost` verification, project overview & setup pages.
- **Milestone 4 — SDK & Service Worker:** `public/sdk.js`, `public/notifybuff-sw.js`, CORS-enabled `/api/sdk/*` endpoints with origin validation & deduplication, `/demo` test customer site.
- **Milestone 5 — Campaign Engine:** `Campaign`, `Delivery`, and `Job` models, MongoDB-backed job queue with lease/lock & bounded exponential backoff, `web-push` batch worker, `404`/`410` expired cleanup, accepted-delivery credit charging & automatic unused/failed refunds, campaign composer & preview UI, `/api/internal/worker/run` (`WORKER_SECRET`), and `/admin` worker trigger.
- **Milestone 6 — Dashboard Analytics:** Recharts subscriber growth chart (7d/30d/90d), privacy-safe subscriber directory, delivery attempt diagnostics, honest accepted-to-click CTR, and real aggregated `/dashboard` overview metrics.
- **Milestone 7 — Hardening & Beta Readiness:**
  - Rate-limiting on `/api/auth/login`, `/api/auth/register`, `/api/projects/[projectId]/campaigns/[campaignId]/send`, `/api/abuse-reports`, and `/api/sdk/*`.
  - Abuse reporting (`AbuseReport` model, `/report-abuse`, `POST /api/abuse-reports`, `/admin/abuse-reports`, `/api/admin/abuse-reports`).
  - Admin / Owner Panel (`/admin`, `/admin/users`, `/admin/projects`, `/admin/abuse-reports`) enforced server-side with `requireAdmin()`.
  - Legal & policy pages (`/privacy`, `/terms`, `/acceptable-use`) and SEO (`src/app/sitemap.ts`, `src/app/robots.ts`).
- **Milestone 8 — Free Production Deployment & Worker Automation:**
  - Zero-cost in-app worker automation: `after()` immediate dispatch on send, opportunistic retry sweep on campaign polling, and `recoverStaleJobs()` stale-lock self-healing (5 min threshold).
  - `GET` + `POST` support on `/api/internal/worker/run` accepting `WORKER_SECRET` or `CRON_SECRET`.
  - Free cron fallbacks via `vercel.json` (Vercel Hobby Cron) and `.github/workflows/worker-cron.yml` (GitHub Actions 15-min cron).
  - Built-in queue & uptime observability on `/api/health` and free-tier `DEPLOYMENT_CHECKLIST.md`.
- **Milestone 9 — Guided First-Time Onboarding:** 6-step wizard (`/dashboard/onboarding`), live domain/HTTPS parser, framework snippets, automatic setup checker + troubleshooting assistant (`/api/projects/[projectId]/check-setup`), free test mode (`/api/projects/[projectId]/test-push`, 0 credits), and persistent `/dashboard` checklist.
- **Milestone 10 — Action-Oriented Dashboard:** 4 live KPI cards (keeping accepted deliveries and clicks strictly separate), 7-day Recharts performance trend, data-driven Next Actions, credit usage forecasting, top campaigns, subscriber sources, browser/device breakdown, and failed delivery explanations.
- **Milestone 11 — Visual Campaign Studio:** Emoji pickers, hero images, up to 2 clickable CTA action buttons (supported in `notifybuff-sw.js`), Desktop/Mobile live previews, browser/recent audience filters, scheduling (`scheduledAt`), live audience & credit estimate, free self-test, and campaign duplication.
- **Milestone 12 — Developer Hub:** Framework SDKs (Next.js, React, Vue, WordPress, Vanilla JS), typed `public/notifybuff.d.ts`, live API playground, HMAC-SHA256 webhooks, searchable API logs & SDK diagnostics (`/api/sdk/diagnostics`), isolated Sandbox projects (`/api/developer/sandbox`), and E-commerce/Blog/SaaS recipes.
- **Milestone 13 — SEO & Marketing Engine:** 8 static use-case/comparison landing pages (`/[slug]`) with JSON-LD `FAQPage` schema & interactive `LivePushPreview`, `/resources` hub (templates, troubleshooting, illustrative benchmarks), updated `sitemap.ts`, and footer links.
- **Milestone 15 — Custom Audience Tagging & Push Automations:** Indexed `tags` & `attributes` on `SubscriptionModel`, `POST /api/sdk/tags` & `POST /api/sdk/events`, tag-based targeting in Campaign Studio, `AutomationModel` (`subscriber_joined`, `tag_added`, `custom_event`) with delay scheduling, worker `send_automation` dispatch & auto-refunds, and `/dashboard/websites/[projectId]/automations`.
- **Milestone 16 — Zero-Friction Setup & No-Code Opt-In Widgets:** `optInWidget` config on `ProjectModel` (`bell`, `banner`, `card`), auto-mounted prompt in `public/sdk.js` with zero JS required, live Widget Builder UI (`PATCH /api/projects/[projectId]/widget`), and 1-click WordPress plugin (`notifybuff-web-push.php`) eliminating manual FTP SW uploads.
- **Milestone 17 — High-Speed Parallel Dispatch & Delivery Reliability:** Adaptive rate-controlled parallel dispatch (25 concurrent sends/chunk + HTTP `429` backoff retry), subscriber `timezone` capture + Campaign Studio Quiet Hours (`10 PM – 8 AM`), and live SSE campaign progress stream (`/api/projects/[projectId]/campaigns/[campaignId]/stream`).

### Notes for Production Deployment
- Add production domain to Google Cloud OAuth **Authorized JavaScript origins**.
- Configure an external cron/scheduler to `POST /api/internal/worker/run` with `Authorization: Bearer <WORKER_SECRET>`.
- For Windows builds inside restricted sandboxes, use `npx next build --webpack`.
