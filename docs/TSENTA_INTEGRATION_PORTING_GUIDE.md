# Tsenta Auto Apply — porting guide (JobTracker → careershound / remotejobsusa.co)

This document describes everything implemented in **JobTracker (SuperInterns)** for Tsenta partner Auto Apply, job catalog sync, credits, and webhooks. Use it to replicate the integration under `careershound` on **remotejobsusa.co**.

**Source repo:** `jinank/JobTracker` (branch `main`, commits through `9685bc3` and earlier Tsenta work).

**Official Tsenta docs:** [SDK quickstart](https://docs.tsenta.com/sdks/quickstart/), [Apply](https://docs.tsenta.com/api/apply/), [Tsenta inbox](https://docs.tsenta.com/api/tsenta-inbox/), [Webhooks](https://docs.tsenta.com/api/webhooks/), [Jobs catalog](https://docs.tsenta.com/api/jobs-database/), [llms-full.txt](https://docs.tsenta.com/llms-full.txt).

---

## 1. What the product does

| Capability | Behavior |
|------------|----------|
| **Job board** | When `TSENTA_PARTNER_KEY` is set, internship sync pulls **US internships** from Tsenta catalog (`canApply: true`) into `job_listings` with `job_sources.ats = 'tsenta'` and `external_id = listingId`. |
| **Auto Apply** | Signed-in user with PDF resume + apply profile spends **1 credit**, server calls Tsenta `POST /applications` with PDF URL, polls + webhook for status. |
| **Mail (live)** | Before each apply: create Tsenta inbox + `mailSource: tsenta_inbox`, use inbox address as `candidate.email` (fixes `mailbox_not_configured`). |
| **Screening** | Status `NEEDS_ANSWERS` → UI dialog → `POST /api/apply/{id}/answers` → Tsenta `applications.answer`. |
| **Credits** | Per-user balance in Supabase; Dodo Payments checkout grants 10 credits; spend/refund via RPC `auto_apply_adjust_credits`. |
| **Public SEO** | Anonymous API/SSR strips `applyUrl` so company links require sign-in (`lib/jobs/publicListingAccess.ts`). |

---

## 2. Architecture

```mermaid
sequenceDiagram
  participant Browser
  participant Next as Next.js API
  participant SB as Supabase
  participant TS as Tsenta Partner API

  Browser->>Next: POST /api/apply
  Next->>SB: spend credit (RPC)
  Next->>TS: inbox.create + mailSource tsenta_inbox
  Next->>SB: signed URL for resume PDF
  Next->>TS: applications.create (Idempotency-Key = attempt UUID)
  Next->>SB: upsert tsenta_applications
  Next-->>Browser: 202 + status queued

  loop Poll queued/running/needs_review
    Browser->>Next: GET /api/apply/{id}
    Next->>TS: applications.get
    Next->>SB: update status
  end

  TS->>Next: POST /api/webhooks/tsenta (signed)
  Next->>TS: applications.get (reconcile)
  Next->>SB: sync status; refund on failed

  Browser->>Next: POST /api/apply/{id}/answers
  Next->>TS: applications.answer
```

**Identity:** Tsenta `externalUserId` = Supabase `users.id` (UUID string). Stable per student; do not rotate.

**Idempotency:** Each apply attempt uses a new `attempt_id` (UUID) as HTTP `Idempotency-Key` and as the credit ledger `ref` for spend/refund.

---

## 3. Dependencies

```json
"@tsenta/sdk": "^0.2.0"
```

Dodo (credits checkout): `dodopayments` SDK + `standardwebhooks` for webhook verify — see `lib/dodo/client.ts`, `app/api/checkout/auto-apply/route.ts`, `app/api/webhooks/dodo/route.ts`.

Node **20+** for app runtime.

---

## 4. Environment variables

Server-only; never expose `TSENTA_PARTNER_KEY` or webhook secrets to the browser.

| Variable | Required | Purpose |
|----------|----------|---------|
| `TSENTA_PARTNER_KEY` | Yes for Auto Apply | `sk_test_…` sandbox, `sk_live_…` live. SDK picks base URL from prefix. |
| `TSENTA_WEBHOOK_SECRET` | Strongly recommended | HMAC verify on `POST /api/webhooks/tsenta`. |
| `DODO_PAYMENTS_API_KEY` | If selling credits | Checkout session create. |
| `DODO_PAYMENTS_WEBHOOK_SECRET` | If selling credits | `payment.succeeded` → grant credits. |
| `DODO_AUTO_APPLY_PRODUCT_ID_USD` / `_INR` or `DODO_AUTO_APPLY_PRODUCT_ID` | If selling credits | Product cart for 10-credit pack. |
| `NEXTAUTH_URL` | Yes | Checkout return URLs. |
| `INTERNSHIP_SYNC_LEGACY` | Optional | `true` = keep Greenhouse/Lever scrapers **in addition** (default: catalog-only when key set). |
| `TSENTA_CATALOG_POSTED_DAYS` | Optional | Default `30`, max 30. |
| `TSENTA_CATALOG_QUOTA_RESERVE` | Optional | Stop catalog fetch when partner quota within N jobs (default `25`). |

**Webhook URL must match the deployed host** that implements `/api/webhooks/tsenta`. For careershound on `www.remotejobsusa.co`, register:

`https://www.remotejobsusa.co/api/webhooks/tsenta`

—not summer2027internships.com unless that is the same deployment.

**Mailbox page in Tsenta:** Not required if you use **Tsenta inbox** (this integration). The [verification-codes / Mailbox API](https://docs.tsenta.com/api/verification-codes/) is only for partners who host their own mail fetcher.

---

## 5. Database migrations (run in order in Supabase SQL editor)

Prerequisites: existing `users` table (JobTracker uses custom `users` synced with auth).

| File | What it adds |
|------|----------------|
| `supabase/migration_v17_tsenta_apply.sql` | `users.apply_profile`, `resume_storage_path`, `tsenta_*` columns; `tsenta_applications` table; `resumes` storage bucket (PDF, 2 MiB). |
| `supabase/migration_v19_auto_apply_credits.sql` | `users.auto_apply_credits`, `auto_apply_credit_ledger`, `tsenta_applications.attempt_id` + `questions`, RPC `auto_apply_adjust_credits` (service_role only). |
| `supabase/migration_v20_tsenta_catalog.sql` | Allow `job_sources.ats = 'tsenta'`. |

Also need internship board schema if missing: `migration_v9_internship_jobs.sql`, `migration_v11_internship_preferences.sql` (resume filename/text on `users`).

**RLS:** Migrations enable RLS on new tables without policies shown in v17/v19 — JobTracker uses **service role** from Next API routes only for these tables. Mirror that pattern or add policies if clients read directly.

---

## 6. File inventory (copy or adapt)

### 6.1 Core Tsenta (`lib/tsenta/`)

| File | Role |
|------|------|
| `config.ts` | Key, webhook secret, catalog sync flags, bucket name, signed URL TTL, daily cap (25). |
| `client.ts` | `Tsenta` SDK wrapper: `ensureTsentaInboxForApply`, `getMemberInboxAddress`, `createApplication`, `getApplication`, `answerApplication`, status mapping, `TsentaApiError`. |
| `profile.ts` | `ApplyProfile` shape, validation, `toCandidatePayload` (maps to Tsenta `Candidate` + `resumeUrl`). |
| `types.ts` | `PublicTsentaApplication`, status unions, `isInFlightStatus`, question helpers. |
| `applications.ts` | Supabase CRUD, webhook sync, **refund on failed**, optional link to Gmail tracker `chains` + `events` on `submitted`. |
| `resumeStorage.ts` | Upload/delete PDF in bucket `resumes`; signed URL for Tsenta. |
| `health.ts` | Partner usage + catalog probe for admin. |
| `unsupportedUrl.ts` | Pre-filter URLs before apply (linkedin, etc.). |

### 6.2 Credits & checkout

| File | Role |
|------|------|
| `lib/autoApplyCredits.ts` | `getAutoApplyCredits`, `spendAutoApplyCredit`, `refundAutoApplyCredit`, `grantAutoApplyPurchase` (RPC). |
| `lib/autoApplyPack.ts` | `AUTO_APPLY_PACK_CREDITS = 10`, label, checkout metadata kind. |
| `lib/autoApplyCheckout.ts` | Metadata keys, `fulfillAutoApplyCheckout` (idempotent grant). |
| `lib/dodo/client.ts` | Dodo client factory. |
| `lib/payments/autoApplyCurrency.ts` | USD/INR product selection. |

### 6.3 Job catalog

| File | Role |
|------|------|
| `lib/jobs/syncTsentaCatalog.ts` | Fan-out catalog search by US state; upsert listings; respect quota. |
| `lib/jobs/normalizeTsentaCatalogJob.ts` | Map `CatalogJob` → `job_listings` row. |
| `lib/jobs/syncInternships.ts` | If `internshipSyncUsesTsentaCatalog()`, call `syncTsentaCatalog` instead of only scrapers. |
| `lib/jobs/publicListingAccess.ts` | Strip `applyUrl` for anonymous clients. |

### 6.4 API routes (`app/api/`)

| Route | Methods | Notes |
|-------|---------|-------|
| `apply/route.ts` | GET list apps + credits; POST start apply | Credit spend → inbox → create → upsert row. |
| `apply/profile/route.ts` | GET/POST apply profile | Returns `tsentaInboxAddress` when inbox exists. |
| `apply/[id]/route.ts` | GET poll single app | Calls `syncApplicationFromTsenta`. |
| `apply/[id]/answers/route.ts` | POST screening answers | Validates choices; 202 after answer. |
| `webhooks/tsenta/route.ts` | POST | Raw body signature verify; `syncApplicationFromTsenta`. |
| `checkout/auto-apply/route.ts` | POST start Dodo checkout; GET confirm | Return path `/find-internships` (change for careershound). |
| `webhooks/dodo/route.ts` | POST | Grant credits on `payment.succeeded`. |
| `admin/tsenta-health/route.ts` | GET | Admin-only health. |
| `user/internship-preferences/resume/route.ts` | POST | **PDF stored first** in `resumes` bucket; text extraction soft-fail for matching. |
| `internships/route.ts` | GET | Strip apply URLs when not authenticated. |
| `cron/sync-internships` | GET cron | Wired in `vercel.json`. |

### 6.5 Client UI & hooks

| File | Role |
|------|------|
| `hooks/useTsentaApply.ts` | `byKey` map, apply/answer/poll/buyCredits, 4s poll for in-flight statuses. |
| `hooks/useApplyProfile.ts` | Profile + `tsentaInboxAddress`. |
| `components/ApplyProfileForm.tsx` | Form + credits + inbox notice. |
| `components/ApplyQuestionsDialog.tsx` | Screening UI. |
| `components/InternshipApplyButton.tsx` | Auto Apply / Answer questions / Applied states. |
| `components/FindJobsApp.tsx` | Wires panels, `handleAutoApply`, refresh profile after apply. |
| `components/InternshipTable.tsx` | Passes `applicationsByKey`, `onAnswer`. |

### 6.6 Scripts & ops

| Script | Command | Purpose |
|--------|---------|---------|
| `scripts/probe-tsenta-partner.mjs` | `npm run probe:tsenta-partner` | Usage/balance smoke test. |
| `scripts/probe-tsenta-catalog.mjs` | `npm run probe:tsenta-catalog` | Catalog access + sample job. |
| `scripts/check-auto-apply-balance.mjs` | — | Partner balance. |
| `scripts/check-user-auto-apply.mjs` | — | User credits + profile (service role). |

---

## 7. Apply flow (server) — implementation checklist

1. **Auth** — `getAppUser()` (or careershound equivalent).
2. **Resolve job** — From `listingId`: load `apply_url`, `external_id` when `ats === 'tsenta'` → pass `listingId` to Tsenta; else pass `jobUrl`.
3. **Guards** — Duplicate in-flight/submitted; daily cap; profile + PDF; unsupported URL heuristics.
4. **Resume** — `createResumeSignedUrl(resume_storage_path)` (~15 min TTL); Tsenta fetches once at apply time.
5. **Credit** — `spendAutoApplyCredit(userId, attemptId)`; on any create failure before success row, `refundAutoApplyCredit`.
6. **Inbox (live)** — `ensureTsentaInboxForApply(userId, { firstName, lastName })`:
   - `client.members.inbox.get` → if no address, `inbox.create`
   - `client.members.mailSource.set({ mailSource: "tsenta_inbox" })`
   - Use returned address in `toCandidatePayload(..., email, resumeUrl)`
7. **Create** — `client.applications.create({ externalUserId, listingId|jobUrl, candidate, reviewBeforeSubmit: false }, { idempotencyKey: attemptId })`
8. **Persist** — `tsenta_applications` with `attempt_id`, `tsenta_application_id`, status from response (usually `queued`).
9. **Errors** — Map Tsenta codes: `already_applied`, unsupported ATS, `job_closed`, profile `missing_fields`; refund credit; student-friendly messages (client scrubs “Tsenta” → “Auto Apply”).

---

## 8. Webhook & polling

- **Webhook:** Verify `X-Tsenta-Signature` on **raw body** via `@tsenta/sdk` `webhooks.constructEvent`. Look up row by `tsenta_application_id`; `syncApplicationFromTsenta` → `getApplication` from Tsenta → update DB.
- **Refund:** When synced status is `failed` and `attempt_id` set, `refundAutoApplyCredit` once (ledger idempotent).
- **Submitted:** JobTracker also creates/updates a **Gmail tracker** `chains` row + `events` — optional for careershound.
- **Polling:** Client polls `GET /api/apply/{id}` every 4s while status ∈ `{ queued, running, needs_review }`. Stops at `needs_answers` (user must click Answer questions).

---

## 9. Candidate payload fields

`ApplyProfile` → Tsenta `Candidate` (see `lib/tsenta/profile.ts`):

- Required for forms: name, phone, address, city, state, zip, education (university/degree).
- Booleans: `over18`, `authorizedToWorkInUS`, `needsSponsorship`, `willingToRelocate` (from profile toggles).
- `resumeUrl`: HTTPS signed URL to PDF (max 5 MiB per Tsenta live rules; bucket limit 2 MiB here).
- **Email:** Tsenta inbox address, not login email, after inbox provisioning.

Trial note from Tsenta docs: if inbox email ≠ resume email, PDF should include matching phone.

---

## 10. Catalog sync

- Trigger: `npm run sync:internships` or Vercel cron `app/api/cron/sync-internships/route.ts`.
- When key set and `INTERNSHIP_SYNC_LEGACY` not true: **only** Tsenta catalog path runs (legacy boards skipped).
- Query: `jobType: INTERNSHIP`, `country: US`, `canApply: true`, `postedWithinDays`, paginate per state.
- Stores `listingId` in `job_listings.external_id` for apply.

**Careershound (full-time jobs):** Change `jobType` / filters in `syncTsentaCatalog.ts` and normalization to match product (e.g. full-time US). Confirm catalog quota and Tsenta account access for that job type.

---

## 11. Credits & Dodo

- Pack: **10 credits** for **$1** (`lib/autoApplyPack.ts`).
- Checkout metadata: `kind: auto_apply_credits`, `userId`.
- Fulfillment: `grantAutoApplyPurchase(userId, paymentId, 10)` on webhook + return URL poll.
- Stripe was removed for this flow; `app/api/webhooks/stripe/route.ts` returns 410 if present.

---

## 12. Tsenta Developer portal checklist

1. **Sandbox:** Create `sk_test_…`, buy test credit, webhook to staging URL, test sandbox job URLs from docs.
2. **Live:** Create `sk_live_…` in Live environment; separate webhook secret on **production host**.
3. **Webhooks:** Signing secret → `TSENTA_WEBHOOK_SECRET` on Vercel; redeploy after rotate.
4. **API keys:** Same environment as deployed key (don’t use live key against staging API).
5. **Partner balance:** Live applies charge partner account (e.g. $0.06/app); student credits are your product layer.
6. **Mailbox:** Leave empty if using Tsenta inbox per member.

---

## 13. Porting to careershound — suggested order

1. Copy `lib/tsenta/*`, credits, Dodo helpers, catalog sync (adjust job type if needed).
2. Run migrations v17, v19, v20 (+ internship schema if missing).
3. Add API routes; wire auth helper used in careershound.
4. Copy hooks + Apply UI components; point “find jobs” page to same patterns as `FindJobsApp`.
5. Set env on **remotejobsusa.co** Vercel project; register webhook on that domain.
6. `npm run probe:tsenta-partner` and `probe:tsenta-catalog` locally with `.env.local`.
7. Deploy; admin hit `/api/admin/tsenta-health` (adapt admin check).
8. Test: sandbox apply → answer sandbox question `yes` → `SUBMITTED`; then live with inbox + screening.

---

## 14. SuperInterns-specific pieces you may skip or replace

| Piece | Notes |
|-------|--------|
| `recordSubmittedApplication` → `chains` / `events` | Gmail application tracker; replace with careershound tracking or omit. |
| `requireSignIn` on public boards | Keep if you want gated apply links. |
| `InternshipMatchPanel` / TXT resume matching | Separate from Tsenta; only PDF path required for apply. |
| Branding strings | “SuperInterns”, `/find-internships` return URL. |
| `TSENTA_DAILY_APPLY_CAP` | Product policy (25/day). |

---

## 15. Verification commands (JobTracker)

```bash
npm run type-check
npm run probe:tsenta-partner   # needs TSENTA_PARTNER_KEY in env
npm run probe:tsenta-catalog
npm run web:build
```

---

## 16. Git history reference (JobTracker)

Major Tsenta-related commits on `main`:

- `d827a67` — Dodo checkout, Tsenta catalog sync, public apply gating
- `49336f2` — Tsenta health + probe scripts
- `41eeeda` / `a0917f0` — Auto Apply PDF UX
- `9685bc3` — Tsenta inbox per student (`mailSource: tsenta_inbox`)

For a literal file dump, diff from before `d827a67` or copy paths listed in §6.

---

*Generated from JobTracker production integration (Dec 2025). Update careershound-specific URLs and job types before go-live.*