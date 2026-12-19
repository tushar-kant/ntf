# NotifyBuff — Universal Credit-Based Billing & Wallet Specification (Addendum)

**Status:** Proposed Draft (extends `NotifyBuff_Antigravity_Build_Spec.md`)  
**Scope:** Replaces fixed-only monthly SaaS billing with a unified, tenant-scoped **Credit Wallet + Ledger** and **Pay-As-You-Go Credit Packs** integrated with the configured UPI/payment gateway.

---

## 1. Core Concept: One Wallet for Everything

Every customer account (`userId`) owns a single **Credit Wallet** used across all metered NotifyBuff capabilities:

- **Push notifications** (MVP — Release 1)
- **Email campaigns** (Release 2+)
- **Automations** (Release 2+)
- **API usage** (Release 2+)
- **Premium templates** (Release 2+)
- **AI tools and other metered features** (Release 2+)

Credits are stored and enforced **server-side only**. The client UI never determines credit cost, pack price, or wallet balance.

---

## 2. Proposed Credit Rates

> [!NOTE]
> These are starting rates and must be validated against actual Web Push, email, and infrastructure costs before general availability.

| Feature | Proposed Credits | Release | Notes |
| --- | ---: | --- | --- |
| 1 push recipient | 1 | Release 1 (MVP) | Metered per campaign send |
| 1 managed email recipient | 2 | Release 2+ | Deferred until email channel launches |
| 1 push + email recipient | 3 | Release 2+ | Combined multi-channel send |
| Premium template | 25–100 | Release 2+ | One-time unlock per template |
| Automation execution | Configurable | Release 2+ | Based on workflow steps |

---

## 3. Credit Packs (INR)

| Pack ID | Price (INR) | Credits | Effective Rate (₹ / 100 credits) |
| --- | ---: | ---: | ---: |
| `pack_49` | ₹49 | 450 | ₹10.89 |
| `pack_99` | ₹99 | 1,000 | ₹9.90 |
| `pack_249` | ₹249 | 2,600 | ₹9.58 |
| `pack_499` | ₹499 | 5,500 | ₹9.07 |
| `pack_999` | ₹999 | 11,500 | ₹8.69 |
| `pack_2499` | ₹2,499 | 30,000 | ₹8.33 |

- Packs are defined in a server-side catalog (`src/lib/plans.ts` / database config).
- Checkout routes accept only `packId` (never a client-supplied `amount` or `credits`).

---

## 4. MongoDB Data Model Additions

### 4.1 User Wallet Fields (on `User`)
```ts
{
  creditBalance: number; // default: 0 (or starter grant), non-negative integer
  lifetimeCreditsPurchased: number;
  lifetimeCreditsUsed: number;
}
```

### 4.2 `CreditLedgerEntry` (Immutable Audit Trail)
```ts
{
  userId: ObjectId;
  projectId?: ObjectId;
  campaignId?: ObjectId;
  type: "purchase" | "starter_grant" | "debit" | "refund" | "admin_adjustment";
  amount: number; // positive for credits added, negative for credits deducted
  balanceBefore: number;
  balanceAfter: number;
  feature: "push_campaign" | "credit_pack" | "email_campaign" | "template" | "automation" | "admin";
  referenceId: string; // e.g. orderId or campaignId (unique idempotency key per operation)
  description: string;
  createdAt: Date;
}
```
- **Index:** Unique compound index on `type + referenceId` (or `idempotencyKey`) to prevent double-crediting or double-charging.
- **Index:** Compound index on `userId + createdAt` for fast wallet history queries.

### 4.3 `PaymentOrder`
```ts
{
  orderId: string; // unique, alphanumeric (e.g. NB<timestamp><rand>)
  userId: ObjectId;
  packId: string;
  amountInr: number;
  creditsToGrant: number;
  status: "pending" | "success" | "failed";
  gatewayStatus?: string;
  verifiedAmountInr?: number;
  createdAt: Date;
  updatedAt: Date;
}
```
- **Index:** Unique index on `orderId`.
- **Index:** Compound index on `userId + createdAt`.

---

## 5. Payment Gateway Integration (`PAYMENT_URL` + `PAYMENT_API_SCT`)

Integrates with the configured gateway (`https://pay.mlbbtopup.in`) using server-only environment variables (`PAYMENT_URL`, `PAYMENT_API_SCT`, `PAYMENT_WEBHOOK_SECRET`).

### 5.1 Create Order (`POST /api/billing/create-order`)
1. Authenticate user session (`userId`).
2. Validate `packId` with Zod against the server-side `CREDIT_PACKS` catalog.
3. Generate unique alphanumeric `orderId`.
4. Create `PaymentOrder` with `status: "pending"`.
5. Call `POST ${PAYMENT_URL}/api/create-order` (`application/x-www-form-urlencoded`) with:
   - `customer_mobile`: user email (or configured identifier)
   - `user_token`: `process.env.PAYMENT_API_SCT`
   - `amount`: `pack.priceInr`
   - `order_id`: `orderId`
   - `redirect_url`: `${NEXT_PUBLIC_APP_URL}/dashboard/billing?orderId=${orderId}`
   - `webhook_url`: `${NEXT_PUBLIC_APP_URL}/api/webhooks/payment` (with optional `?secret=...`)
   - `remark1`: `notifybuff-${userId}`
   - `remark2`: `credits-${pack.id}`
6. Return `{ paymentUrl, orderId }` to the client.

### 5.2 Verify / Check Order Status (`POST /api/billing/check-status`)
1. Authenticate user session and verify `PaymentOrder.userId === session.userId`.
2. If `PaymentOrder.status === "success"`, return idempotently without re-crediting.
3. Call `POST ${PAYMENT_URL}/api/check-order-status` with `user_token` and `order_id`.
4. Confirm `status === true` or `txnStatus` is `"COMPLETED"` / `"SUCCESS"`, and verify `Number(result.amount) === order.amountInr`.
5. Atomically transition `PaymentOrder` (`status: { $ne: "success" }` -> `"success"`), increment `User.creditBalance` (`$inc`), and write a `CreditLedgerEntry`.

### 5.3 Payment Webhook (`POST /api/webhooks/payment`)
1. Validate optional `PAYMENT_WEBHOOK_SECRET` query/header secret if configured.
2. Validate `order_id` format (`/^[A-Z0-9]+$/i`) and confirm `PaymentOrder` exists in MongoDB before calling the gateway (DoS prevention).
3. Double-check status via `POST ${PAYMENT_URL}/api/check-order-status` (never trust webhook payload alone).
4. Verify paid amount matches `order.amountInr`.
5. Atomically mark `PaymentOrder` as `"success"`, increment `User.creditBalance`, and insert `CreditLedgerEntry`.

---

## 6. Campaign Metering & Atomic Deduction (MVP)

- Before queuing a push campaign, check `user.creditBalance >= estimatedCredits`.
- Reserve or deduct credits atomically (`User.findOneAndUpdate({ _id: userId, creditBalance: { $gte: cost } }, { $inc: { creditBalance: -cost } })`) so concurrent requests cannot overdraw the wallet.
- Record every deduction and any unused/failed refund in `CreditLedgerEntry`.

---

## 7. Confirmed Product Decisions

1. **Free Monthly Credits:** Every new account receives a monthly basic credit allowance (`500` free credits/month, configurable server-side) that renews on the **1st of each UTC month** (`freeCredits`). Purchased pack credits (`paidCredits`) never expire on monthly reset; debits consume `freeCredits` first, then `paidCredits`.
2. **Release 1 Scope:** Includes **Web Push + Email Campaigns + Universal Credit Wallet + Credit Pack Top-ups** sharing the same wallet.
3. **Deduction & Refund Rule:** Credits are reserved/checked before sending, charged only per **accepted** delivery (excluding permanent `404/410` expired push subscriptions or hard failures), and **unused/failed/cancelled** campaign credits are automatically refunded to the wallet.
4. **Database Name:** Dedicated MongoDB database `notifybuff`.
