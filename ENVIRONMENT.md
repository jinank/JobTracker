# SuperInterns (Next.js) – environment variables

## Quick start (Reach Out / recruiters)

1. Copy **`cp .env.example .env.local`** (or merge into your existing `.env.local`).
2. Add **at least one** provider key below ( **`HUNTER_API_KEY`** is the simplest if Clay is paywalled).
3. Restart the Next dev server.

### Result limit (free API tiers)

- **`RECRUITER_MAX_RESULTS`** (optional, default **`5`**) — caps how many people Reach Out returns from Hunter, Apollo, Clay, and local fallbacks. Hunter’s free plan rejects large `limit` values; keeping this at **5** avoids pagination errors.

### Provider order

By default the API tries **`hunter` → `happenstance` → `apollo` → `clay`** and uses the **first** provider that returns people. Override with:

```env
REACH_OUT_PROVIDERS=clay,hunter,apollo
```

---

## Reach Out → Happenstance (optional, network search)

[Happenstance](https://happenstance.ai) searches **your professional graph** (connections and optional groups)—not the whole internet. It complements Hunter’s domain directory: good for **warm paths** when you have overlapping networks.

- **Quickstart / API:** [developer.happenstance.ai/quickstart](https://developer.happenstance.ai/quickstart)  
- **API key:** [happenstance.ai/api/keys](https://happenstance.ai/api/keys)

```env
HAPPENSTANCE_API_KEY="your_key"
# Optional: also search friends’ connections (default false)
# HAPPENSTANCE_INCLUDE_FRIENDS_CONNECTIONS=true
# Poll interval & max wait (ms) — search often completes in 30–60s
# HAPPENSTANCE_POLL_MS=4000
# HAPPENSTANCE_MAX_WAIT_MS=55000
```

**Important:** Results are scoped to the **Happenstance account that owns the API key**. In a multi-user product, every SuperInterns user shares that same graph unless you issue per-user keys or integrate Happenstance per account.

Searches run **asynchronously**; the server polls until `COMPLETED` or timeout (see env above). Uses credits per [Happenstance billing](https://developer.happenstance.ai/).

---

## Reach Out → Hunter.io (recommended alternative to Clay)

[Hunter.io](https://hunter.io) **Domain Search** lists people with emails found for a company domain (name, job title, LinkedIn when available). Free accounts include **limited** searches per month—check Hunter’s pricing.

1. Sign up at [hunter.io](https://hunter.io) → **API** → create an API key.
2. In `.env.local`:

```env
HUNTER_API_KEY="your_key"
```

SuperInterns calls `GET https://api.hunter.io/v2/domain-search?domain=...` using the guessed company domain. Results are **filtered** toward recruiter/HR-style titles when possible; if none match, it shows a broader slice of contacts at that domain with an info message.

---

## Reach Out → Apollo.io (optional)

Some Apollo API keys **cannot** use `mixed_people/api_search` on free plans (`API_INACCESSIBLE`). If yours works, set:

```env
APOLLO_API_KEY="your_key"
```

The app will skip Apollo automatically when Apollo returns that error and try the next provider in `REACH_OUT_PROVIDERS`.

---

## Reach Out → Clay (optional)

Clay often requires **paid credits** to return enrichment data. If you use a Clay table **webhook**:

- **`CLAY_WEBHOOK_URL`** – e.g. `https://app.clay.com/webhook/...` (alias: `CLAY_TABLE_WEBHOOK_URL`)
- **`CLAY_API_KEY`** (optional) – `Authorization: Bearer <key>` on the webhook request ([clay-gtm-cli](https://github.com/bcharleson/clay-gtm-cli) pattern)

### Get `CLAY_WEBHOOK_URL` in Clay

1. Open [app.clay.com](https://app.clay.com) → your workspace.
2. Create or open a table for “find people at company”.
3. Set the **source** to **Webhook** and copy the URL.
4. Paste into `.env.local`.

### Clay table contract

**Request body** (from SuperInterns):

```json
{
  "company": "Acme Corp",
  "domain": "acme.com",
  "recruiter_title_filters": ["recruiter", "hiring manager", "..."],
  "source": "summer-internships-reach-out"
}
```

**Response body** – include an array as `{ "people": [ ... ] }`, `{ "results": [ ... ] }`, or equivalent (see previous docs). For immediate UI updates, return people in the **same HTTP response** as the webhook (not only an async callback).

The API key under Clay **Settings → API key** is not a substitute for the table webhook URL.

---

## Merging with Gmail data

Whatever provider you use, recruiter names already extracted from **synced job emails** are **merged** in and de-duplicated when possible.

---

## Branded sign-in emails (Supabase / Resend)

Email magic-link sign-in uses Supabase Auth. By default Supabase sends a generic message from `noreply@mail.app.supabase.io` (“Confirm your signup”, powered by Supabase footer).

**Recommended:** set **`RESEND_API_KEY`** so the app sends a branded email from your domain:

```env
RESEND_API_KEY=re_...
AUTH_EMAIL_FROM=SuperInterns <auth@summer2027internships.com>
```

1. Sign up at [resend.com](https://resend.com) and verify `summer2027internships.com` (or use `onboarding@resend.dev` for local testing only).
2. Add the keys above to `.env.local` and Vercel Production, then redeploy.

**Without Resend:** paste `supabase/email-templates/magic-link.html` into **Supabase Dashboard → Authentication → Email Templates** for **Magic Link** and **Confirm signup**. Set the subject to `Sign in to SuperInterns`. Under **Authentication → Settings**, set the sender name to **SuperInterns**.

---

## One-click auto-apply

Server-side apply uses `TSENTA_PARTNER_KEY` in `.env.local` (never expose it to the browser). An `sk_test_` key runs in the sandbox, where nothing reaches an employer; an `sk_live_` key submits real applications. Run `supabase/migration_v17_tsenta_apply.sql`, `supabase/migration_v19_auto_apply_credits.sql`, and `supabase/migration_v21_referrals.sql` in the SQL editor, then add:

```env
TSENTA_PARTNER_KEY=
# Signing secret for POST /api/webhooks/tsenta (from Tsenta → Webhooks → signing secret; must match the endpoint host)
# TSENTA_WEBHOOK_SECRET=

Register the webhook on the **same production host** you deploy this app to, e.g. `https://www.summer2027internships.com/api/webhooks/tsenta` (not a host that does not ship this route). After you save the endpoint in Tsenta, paste the new secret into Vercel and redeploy. Admins can call `GET /api/admin/tsenta-health` when signed in to confirm the partner key and catalog access.
# Auto Apply credit packs (10 credits) via Dodo Payments — USD and INR products in the dashboard
DODO_PAYMENTS_API_KEY=
DODO_PAYMENTS_WEBHOOK_SECRET=
# DODO_PAYMENTS_ENVIRONMENT=test_mode
# DODO_AUTO_APPLY_PRODUCT_ID_USD=
# DODO_AUTO_APPLY_PRODUCT_ID_INR=
# Optional single product with adaptive pricing: DODO_AUTO_APPLY_PRODUCT_ID=
# Display label for INR packs (actual charge = product price in Dodo): AUTO_APPLY_PACK_PRICE_INR_PAISE=9900
```

Until the key is set, Apply stays a career-page link. Each application uses one credit, returned if it fails.

**Live mail:** Tsenta must read employer verification codes. The app creates a **Tsenta inbox** per student on first Auto Apply and uses that address on applications (no Tsenta **Mailbox** API required on your partner account). Alternatives: configure [Tsenta Mailbox](https://docs.tsenta.com/api/verification-codes/) in the dashboard, or have students connect Gmail in Tsenta with matching candidate email.

### Internship listings from Tsenta

When `TSENTA_PARTNER_KEY` is set, `npm run sync:internships` (and the Vercel cron) ingest **US internships from the Tsenta jobs catalog** (`canApply` only) instead of Greenhouse/Lever/Fantastic. Apply uses each row’s `listingId` automatically. Run `supabase/migration_v20_tsenta_catalog.sql` in the SQL editor.

Your partner account needs **jobs database access** (see `npm run probe:tsenta-catalog`). Each job returned counts against catalog quota; sync fans out by US state up to `TSENTA_CATALOG_QUOTA_RESERVE` (default 25) jobs remaining.

To keep the old board scrapers as well, set:

```env
INTERNSHIP_SYNC_LEGACY=true
```

Optional:

```env
TSENTA_CATALOG_POSTED_DAYS=30
TSENTA_CATALOG_QUOTA_RESERVE=25
```
