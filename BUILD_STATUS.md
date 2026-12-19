# NotifyBuff Build Status

Last updated: 2026-12-20

## Current Milestone: Milestone 5 — Campaign Engine (Implemented)

### Completed Tasks
- **Milestone 1–4 (Verified):** Next.js 16 App Router, live MongoDB Atlas (`notifybuff`), Email/Google OAuth + phone login, Universal Credit Wallet (500 monthly credits + INR packs + UPI gateway), Admin Panel (`/admin`), Per-project encrypted VAPID keys + Domain verification, `public/sdk.js`, `public/notifybuff-sw.js`, `/demo` customer test site.
- **Milestone 5 (Implemented):**
  - Added `Campaign`, `Delivery`, and `Job` Mongoose models with required indexes and unique `idempotencyKey`.
  - Implemented `campaign.service.ts` (draft creation, verified-domain check, active-subscriber targeting, atomic credit reservation, cancellation + automatic credit refund).
  - Implemented `worker.service.ts` (MongoDB job locking, bounded batching & concurrency, `web-push` delivery, `404`/`410` expired subscription cleanup, bounded exponential backoff retries, accepted-delivery credit charging & automatic unused/failed credit refunds).
  - Added APIs: `/api/projects/[projectId]/campaigns/*` (`GET`, `POST`, `PATCH`, `/send`, `/cancel`), `/api/internal/worker/run` (`WORKER_SECRET`), and `/api/admin/worker/run`.
  - Built campaign list, composer with live browser preview & send confirmation, and campaign detail pages.
  - Added worker retry/error normalization unit tests.

### Pending Tasks
- **Milestone 6:** Subscriber list (`/subscribers`), project analytics (`/analytics`), delivery logs (`/deliveries`), and Recharts overview charts.
- **Milestone 7:** Auth/campaign rate limits, abuse reporting, full E2E Playwright tests, SEO sitemap/robots, and production deployment.

### Known Issues / Notes
- Windows Turbopack builds inside the sandbox hit `os error 5` on junction creation; `npx next build --webpack` is used.
