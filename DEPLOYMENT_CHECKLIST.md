# NotifyBuff — Free-Tier Production Deployment Checklist (Milestone 8)

All items below use **100% free tiers** with zero paid external services.

## 1. Free Infrastructure Stack
- **Hosting:** Vercel Hobby (Free) — automatic Next.js builds, HTTPS, and `after()` background execution.
- **Database:** MongoDB Atlas M0 Sandbox (Free 512 MB) — dedicated `notifybuff` database.
- **Worker Automation (3 Free Layers Built-In):**
  1. **Instant Dispatch (`after()`):** `POST /api/projects/[projectId]/campaigns/[campaignId]/send` immediately executes `runWorkerBatch()` in-app right after returning the response.
  2. **Self-Healing Retries & Poll Sweep:** `recoverStaleJobs()` automatically unlocks crashed jobs after 5 minutes, and `GET /api/projects/[projectId]/campaigns/[campaignId]` sweeps any due retry jobs via `after()`.
  3. **Free Cron Fallback:**
     - **Vercel Cron (`vercel.json`):** Free daily sweep via `GET /api/internal/worker/run` (set `CRON_SECRET` or `WORKER_SECRET` in Vercel env vars).
     - **GitHub Actions (`.github/workflows/worker-cron.yml`):** Free 15-minute sweep — add `APP_URL` and `WORKER_SECRET` in GitHub *Settings → Secrets and variables → Actions*.

## 2. Environment Variables (Production)
Generate 32-byte secrets with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`:
- `NODE_ENV=production`
- `NEXT_PUBLIC_APP_URL=https://your-domain.com`
- `AUTH_URL=https://your-domain.com`
- `MONGODB_URI=...` (MongoDB Atlas M0 connection string)
- `AUTH_SECRET=...`
- `DATA_ENCRYPTION_KEY=...`
- `WORKER_SECRET=...`
- `CRON_SECRET=...` (optional, if using Vercel Cron)
- `VAPID_SUBJECT=mailto:you@your-domain.com`
- `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `PAYMENT_URL`, `PAYMENT_API_SCT`, `PAYMENT_WEBHOOK_SECRET`

## 3. Google Cloud OAuth (Free)
- In Google Cloud Console → *APIs & Services → Credentials → OAuth 2.0 Client ID*:
  - Add `https://your-domain.com` to **Authorized JavaScript origins**.

## 4. Built-in Free Health & Queue Check
- Monitor `GET https://your-domain.com/api/health` — returns database connectivity, process uptime, and worker queue counts (`pending`, `processing`, `failed`).
