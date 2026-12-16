# 03 — Keystone Placement Advisors map

## 1. What Keystone is to the directory

| | Directory (sacramentoelderlycare.com) | Keystone (keystoneplacement.com) |
|---|---|---|
| Role | Top of funnel. Ranks in Google, captures family inquiries | Fulfilment. Advisors call families, assess, match, arrange tours, collect referral fees |
| Business model | Free for families; no ads | Free for families; communities pay a referral fee under a signed agreement |
| People | — | Placement specialists Mike Her and Jose Aranda handle follow-up calls |
| Brand | Sacramento Assisted Living Directory (`BRAND_NAME` in `src/lib/constants.ts`) | Navy #16313B, teal #12807C, brass #B0894F, paper #F7F4EE, sand #ECE4D6, gray #5E7077; Fraunces + Montserrat |
| Code | this repo | `acts2man/keystone-placement-advisors` (Lovable project "Keystone Placement Advisors", id `dab308c8-…`) |
| Stack | Vite SPA, Netlify | TanStack Start (React SSR + server functions), Netlify (`publish = dist/client`), Lovable |
| Database | `egkijquraggcubnhwfho` (anon key in browser) | same project, via `EXTERNAL_SUPABASE_URL` + service role key on the server |

Both sites write to the same `leads` table, distinguished by `source`
(`directory`, `placement-site`, or whatever the ingest caller sends).

## 2. Keystone routes (GitHub copy, 2026-07-21)

Public, SSR, each with its own `head()` title + description (no canonicals):
`/` · `/about` · `/how-it-works` · `/care-options` · `/paying-for-care` ·
`/for-professionals` (title is just "Send the 602 & H&P") · `/contact` ·
`/community-profile` (partner self-serve form, token-gated) · `/agreement` (fee
agreement signing, token-gated) · `/auth` · `/dashboard`.

Admin (`/admin/*`, role-gated): index (dashboard), leads, voice-leads, referrals,
placements, communities, commissions, assessments, settings.

Server endpoints:
- `POST /api/public/ingest-lead` — requires header `x-ingest-secret = INGEST_SECRET`.
  Validates with zod, de-dupes on `external_id`, inserts into `leads` with the service
  role, emails `advisors@keystoneplacement.com` via Resend.
- `/api/public/community-profile`, `/api/public/agreement` — token-based partner flows.
- Server functions in `src/lib/submissions.functions.ts` (`submitLead`,
  `submitReferral`) and `src/lib/admin/admin.functions.ts` (all admin CRUD).

Keystone has no `robots.txt`, no `sitemap.xml`, and no JSON-LD in the repo copy.

## 3. Lead flows end to end

```mermaid
sequenceDiagram
  participant F as Family
  participant D as Directory (browser)
  participant DB as Supabase egk
  participant NL as notify-lead (edge fn)
  participant K as Keystone /api/public/ingest-lead
  participant R as Resend
  F->>D: submits InquiryForm
  D->>DB: INSERT leads (anon) — trigger classify_lead sets lead_type
  D->>NL: invoke notify-lead  ⚠ 404 today (not deployed)
  NL->>DB: rpc should_notify_lead(id)
  NL->>R: team email + family confirmation
  NL->>K: POST lead with external_id = lead id
  K->>DB: dedupe on external_id, else INSERT leads (service role)
  K->>R: email advisors@keystoneplacement.com
```

Design flaw to resolve before re-enabling the forward: the directory already inserted
the row into the **same** `leads` table. Keystone's ingest de-dupes on `external_id`,
but the directory row has `external_id = null` and its own `id`, so the forward would
create a **second row** for the same family. Because both apps share one database, the
forward is unnecessary: Keystone admin can read directory leads directly
(`source='directory'`). Recommended: drop `forwardToPlacement` and have Keystone notify
from a database trigger or from `notify-lead` itself.

Other flows:
- **Holly phone calls:** caller → Telnyx SIP → ElevenLabs agent "Holly" → post-call
  webhook → `holly-intake` → email to `INTAKE_TO_EMAIL` + row in `voice_leads`.
  Keystone admin has a Voice Leads tab. Voice leads are not in `leads`, so they don't
  show in the directory admin or feed placements.
- **Keystone site form:** `submitLead` → `leads` with `source='placement-site'`. Writes
  non-existent columns (`relationship_to_senior`, `preferred_area`, `timeline`,
  `situation`) → likely failing; 0 such rows exist.
- **Professional referrals:** `submitReferral` → `referrals` (0 rows).
- **Partner onboarding:** admin creates `communities` row → `send-community-email`
  sends the `invite_token` link → partner completes `/community-profile` → admin sends
  agreement → partner signs at `/agreement` (`sign_token`) → `finalize-agreement`
  countersigns and stores the PDF in bucket `agreements`.
- **Placement → money:** `leads` → `assessments` → `placements` (stage, tour, move-in)
  → `commissions` (expected/received). All empty so far.

## 4. Cross-site linking and SEO relationship

- The directory's emails and copy say "free placement advisors" / "a care advisor will
  reach out" without naming Keystone. Decide deliberately whether the directory names
  Keystone as its advisor partner (helps trust and brand searches; the directory must
  still read as an independent directory, which matters for YMYL trust).
- If they link to each other, use normal followed links in context (About page,
  advisor CTA), not sitewide footer links, and never a link exchange scheme.
- Keystone is server-rendered, so its pages are crawlable pre-JS — the directory is not.
- Keystone needs before launch: real phone number, `robots.txt`, `sitemap.xml`,
  canonical tags, `Organization`/`LocalBusiness` JSON-LD, Google Business Profile.
