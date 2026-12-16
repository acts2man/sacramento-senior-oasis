# 02 — Database and Supabase map

## 1. Which Supabase project is which

| Project ref | Name in dashboard | Status | Used by |
|---|---|---|---|
| **`egkijquraggcubnhwfho`** | "Keystone Placement Advisors" | **Live, the one to use** (Troy confirmed 2026-12-16) | Directory client, Keystone server functions, Holly webhook |
| `wpteorrcrpezpngpmzcn` | Lovable Cloud (old) | Legacy | Still in this repo's `.env` and `supabase/config.toml`. Not used by the app |
| `brduvtoehhkpwhpxdzua` | Keystone's Lovable Cloud | Legacy | Keystone repo `supabase/config.toml`. Keystone talks to the external project through `EXTERNAL_SUPABASE_*` env vars |

`egkijquraggcubnhwfho` is **shared with other products**: besides `public` (this
venture) it holds schema `listingline` (15 tables, a separate voice-agent product) and
`molt` (11 tables). Never touch those schemas from this project's work, and remember
advisor warnings may come from them.

Project URL: `https://egkijquraggcubnhwfho.supabase.co`. The publishable key is
hardcoded in `src/integrations/supabase/client.ts` (publishable keys are safe in a
browser; RLS is what protects data).

## 2. Tables in `public` (live, 2026-12-16)

All have RLS enabled. Row counts are as of the date above.

### Directory + shared lead tables

**`leads`** (57 rows; 2026-05-27 → 2026-12-15) — every web inquiry from both sites.
`id uuid, created_at, updated_at, full_name!, phone!, email!, relationship, care_type,
inquiry_for_city, budget_range, move_in_timeline, message, source! (default
'directory'), status!, internal_notes, assigned_to, source_detail, source_url,
external_id, inquiry_for_community_id, inquiry_for_community, source_page,
lead_type!, classified_by!, classification_reason`.
- Today all 57 have `source='directory'`: 28 real leads, 29 solicitations (28 from
  `/contact`). Most real leads come from facility pages (`source_page = /:id`).
- `lead_type`, `classified_by`, `classification_reason` are written by the trigger.

**`lead_classification_keywords`** (87 rows) — `keyword, category, created_at`. Editable
rules for the classifier. Admin-only RLS.

**`voice_leads`** (79 rows; 2026-07-20 → 2026-12-06) — Holly phone intakes.
`caller_*`, `resident_name, resident_dob, current_location, discharge_date,
preferred_area, care_level, mobility, memory_behavior, medical_flags,
caregiver_burnout, payer_type, budget, veteran, urgency, fit_assessment,
transcript_summary, transcript jsonb, is_urgent!, source! ('voice'), status!,
assigned_to, internal_notes`. All 79 are still `status='new'`.

**`claim_requests`** — **does not exist here.** Defined in
`supabase/migrations/20260523073432_claim_requests.sql` (old Lovable Cloud only).

### Keystone operating tables

| Table | Rows | Purpose | Links |
|---|---|---|---|
| `communities` | 1 | Partner communities: contact, licence, care capabilities, pricing by room type, acuity yes/no fields, payer types, agreement/W-9 info, `invite_token` for the self-serve profile form | ← `placements`, ← `community_agreements` |
| `community_agreements` | 5 (1 signed, 4 void) | Referral fee agreements: fee %, installments, guarantee days, signatory, `sign_token`, IP/user-agent, countersign, `executed_pdf_path` (storage bucket `agreements`) | → `communities` |
| `placements` | 0 | Lead → community pipeline: `stage`, tour/move-in dates | → `leads`, → `communities`; ← `commissions` |
| `commissions` | 0 | Expected/received amount, status, invoiced/paid dates | → `placements` |
| `assessments` | 0 | ADLs, mobility, cognition, medical flags, financial fit, recommendation | → `leads` |
| `referrals` | 0 | Professional referrals (discharge planners): org, patient initials, discharge date, urgency | — |
| `profiles` | 1 | Auth profile mirror (`handle_new_user`) | → `auth.users` |
| `user_roles` | 1 | `role app_role` (`admin, staff, user, advisor`) | → `auth.users` |

Note: `placements.lead_id` points at `leads` only. Phone leads in `voice_leads` cannot
be placed or assessed until they are copied into `leads`. There is no
`community` ↔ directory-facility link yet (directory facilities are static TS, see
`01-repo.md §3`).

## 3. RLS summary

- `leads`: **anon + authenticated may INSERT** with `WITH CHECK (true)`. Admin/staff
  read and update; admin deletes. The tighter check in
  `drizzle/migrations/0000_restrict_public_lead_submissions.sql` is **not applied**.
- `voice_leads`: admin-only select/update/delete. Inserts come from the service role.
- Keystone tables: admin manages; staff read (communities/agreements also allow staff
  insert/update).
- `user_roles`: users see their own roles only.
- The `anon` role has broad table GRANTs on every public table; RLS is the only gate.
  Do not disable RLS on any table, ever.
- Storage buckets: `agreements` (private), `call-recordings` (private),
  `support-attachments` (private), `screenshots` (public), `voice-previews` (public).

## 4. Functions and triggers

| Function | Security | What |
|---|---|---|
| `classify_lead()` | definer | `BEFORE INSERT/UPDATE` trigger on `leads`. Message-first rules, keywords table, protects manual choices. Source: `docs/external-supabase-lead-classification.sql` |
| `should_notify_lead(_lead_id)` | definer | Returns boolean only; used by `notify-lead` to skip solicitations |
| `has_role(_user_id, _role)` | definer | Used by RLS and by the directory admin gate |
| `handle_new_user()` | definer | Creates `profiles` row on signup |
| `set_updated_at()` | invoker | `voice_leads` update trigger |

Security advisor (2026-12-16): anon can execute the three definer functions via RPC
(expected for `should_notify_lead`, worth revoking for `handle_new_user`), leaked-
password protection is off, `pg_net` sits in `public`. The `listingline` warnings
belong to the other product.

## 5. Edge functions

| Function | Deployed on egk? | Repo copy | Notes |
|---|---|---|---|
| `holly-intake` | yes, v5, no JWT | `supabase/functions/holly-intake` (**stale**) | ElevenLabs post-call webhook → Resend email to `INTAKE_TO_EMAIL` + insert `voice_leads` with service role |
| `notify-lead` | **no** | `supabase/functions/notify-lead` | Called by every directory inquiry. **404 in production** |
| `notify-claim` | **no** | `supabase/functions/notify-claim` | Called by claim dialog |
| `send-community-email` | yes, JWT | not in either repo | Keystone admin → community invite emails |
| `finalize-agreement` | yes, JWT | not in either repo | Keystone agreement execution |
| `zz-migrate-files` | yes, JWT | not in either repo | One-off migration helper; candidate for deletion |

Secrets `notify-lead` expects when it is deployed: `RESEND_API_KEY`,
`LEAD_TEAM_EMAILS` (optional), `LEAD_FROM_EMAIL` (optional), `PLACEMENT_INGEST_URL`,
`INGEST_SECRET`. Deploying it is a production change — get Troy's go-ahead.

## 6. Where schema changes live (messy — read before changing)

There is **no single migration history** for `egkijquraggcubnhwfho`:
- `supabase/migrations/*.sql` in this repo were written for the old Lovable Cloud.
- `drizzle/` exists but `schema.ts` is empty and its one migration is unapplied.
- `docs/external-supabase-lead-classification.sql` is the rerunnable classifier script.
- Keystone repo root has `supabase-external-migration.sql`,
  `supabase-external-communities-migration.sql`, `supabase-external-leads-ingest.sql`.

Rule going forward: check the live schema with the Supabase MCP (`list_tables`,
`execute_sql` on `information_schema`) before writing SQL, apply changes as a named
migration, and record it in this file.
