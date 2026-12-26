# System map — Sacramento directory + Keystone Placement Advisors

**Read this before building anything.** This folder is the reference map of how the
directory (sacramentoelderlycare.com), its database, and Keystone Placement Advisors
(keystoneplacement.com) fit together, plus the SEO rules every change has to respect.

Last verified: **2026-12-16**, against `main` at `b12aae3`, the live Supabase project
`egkijquraggcubnhwfho`, the GitHub copy of `acts2man/keystone-placement-advisors`
(last commit `74e08a3`, 2026-07-21), and DataForSEO. Anything marked *(unverified)*
was inferred from code, not checked live. Re-verify before acting on a fact that
might have changed — especially database state.

| File | What it covers |
|---|---|
| [01-repo.md](./01-repo.md) | Directory codebase: routes, data layer, components, build gates, tests |
| [02-database.md](./02-database.md) | Supabase projects, every table, RLS, triggers, RPCs, edge functions, drift |
| [03-keystone.md](./03-keystone.md) | Keystone app, admin, and the lead hand-off between the two businesses |
| [04-seo-current.md](./04-seo-current.md) | How SEO is implemented today, measured rankings and backlinks, known gaps |
| [05-seo-playbook.md](./05-seo-playbook.md) | How SEO *should* work: rules for meta, keywords, content, internal links, schema, backlinks, and a new-page checklist |

## The whole system on one page

```mermaid
flowchart LR
  subgraph Directory["sacramentoelderlycare.com (Vite + React SPA on Netlify)"]
    D_DATA["Static data in bundle\ncurated.ts (24) + imported.generated.ts (742)\n= 766 facilities"]
    D_PAGES["Pages: home, city x care-type,\nfacility /:id, guides, admin"]
    D_FORM["InquiryForm"]
    D_CLAIM["ClaimListingDialog"]
    D_ADMIN["/admin (Leads, Dashboard)"]
  end

  subgraph SB["Supabase egkijquraggcubnhwfho (shared by both businesses)"]
    LEADS[(leads)]
    VOICE[(voice_leads)]
    KW[(lead_classification_keywords)]
    KTABLES[(communities, community_agreements,\nplacements, commissions,\nassessments, referrals)]
    TRIG{{classify_lead trigger}}
    EF_HOLLY["edge fn: holly-intake"]
    EF_OTHER["edge fns: send-community-email,\nfinalize-agreement, zz-migrate-files"]
  end

  subgraph Keystone["keystoneplacement.com (TanStack Start SSR, Lovable)"]
    K_SITE["Marketing pages + LeadForm + ReferralForm"]
    K_INGEST["/api/public/ingest-lead"]
    K_ADMIN["/admin (8 tabs)"]
  end

  ELEVEN["Holly (ElevenLabs + Telnyx)"]
  RESEND["Resend email"]

  D_PAGES --> D_FORM -->|"insert (anon)"| LEADS
  LEADS --> TRIG --> KW
  D_FORM -->|"invoke notify-lead"| SB
  D_CLAIM -.->|"insert claim_requests\n(TABLE MISSING)"| SB
  D_ADMIN -->|"read/update (admin role)"| LEADS
  ELEVEN -->|post-call webhook| EF_HOLLY --> VOICE
  EF_HOLLY --> RESEND
  K_SITE -->|"server fn, service role"| LEADS
  K_INGEST -->|"service role"| LEADS
  K_ADMIN -->|"service role / admin"| LEADS & VOICE & KTABLES
```

Automatic follow-up after an inquiry (call booking, quick questions, next-day and
day-four emails) is described in [06-lead-followup.md](./06-lead-followup.md).

## Critical findings from this mapping pass (2026-12-16)

Update: findings 1 and 2 were fixed on the live project on 2026-12-16 (PRs #34, #35).

These are live problems, found while mapping. None were fixed in this PR — the map
is documentation only. Each needs its own change.

1. **Directory lead emails are not being sent.** `InquiryForm` saves the lead, then
   calls the `notify-lead` edge function on `egkijquraggcubnhwfho`. That function is
   not deployed there. Edge logs show `POST /functions/v1/notify-lead → 404` for the
   most recent lead (2026-12-15 16:27 UTC). The lead row is saved, but no team email,
   no family confirmation email, and no forward to Keystone's intake happen.
   `notify-claim` is also not deployed there. See [02-database.md §5](./02-database.md#5-edge-functions).
2. **"Claim this listing" cannot save.** `ClaimListingDialog` inserts into
   `claim_requests`, which does not exist in `egkijquraggcubnhwfho` (it was created in
   the old Lovable Cloud project). Every claim submission errors.
3. **Keystone's own lead form likely fails.** Keystone's `submitLead` server function
   writes columns `relationship_to_senior`, `preferred_area`, `timeline`, `situation`,
   which do not exist on `leads` (the real columns are `relationship`,
   `inquiry_for_city`, `move_in_timeline`, `message`). Consistent with this, there are
   0 leads with `source = 'placement-site'`. *(Based on the GitHub copy; the published
   Lovable version may differ.)*
4. **Keystone shows a placeholder phone number** — `(916) 000-0000` — in its header,
   footer, top bar, contact page, about page, home page and error messages.
5. **The public lead INSERT policy is wider than the repo says.** The live policy
   "Anyone can submit a lead" has `WITH CHECK (true)`. The repo's
   `drizzle/migrations/0000_restrict_public_lead_submissions.sql` (status must be
   `new`, no `assigned_to`, no `internal_notes`) has not been applied here.
6. **Brand name — resolved 2026-12-16.** Troy confirmed the brand is **Sacramento
   Assisted Living Directory**, which is what the code (`BRAND_NAME`), `index.html`,
   emails and schema already use. `CLAUDE.md` said "Sacramento ElderCare Directory"
   and was corrected. Google has still indexed older variants; keep every surface on
   the one name so they consolidate.
7. **Every URL serves the same pre-JS HTML** (SPA, no prerendering). Titles, meta,
   JSON-LD and links exist only after JavaScript runs. Scoped in
   `docs/prerendering-scope.md`; still the single biggest technical SEO limit.

## Ground rules that apply everywhere (from CLAUDE.md, memory and code comments)

- **No facility phone numbers**, ever — not in data, UI or schema. All inquiries go
  to the directory line `(916) 270-1565` and the form (`src/types/facility.ts` header).
- **No fabricated content.** YMYL. No invented prices, amenities, photos, ratings,
  hospitals or cost figures. Absent data renders as absent, not guessed.
- **Licence claims are build-gated** against the CCLD roster CSV; the build fails on
  an unsubstantiated claim (`vite.config.ts` `licenseGatePlugin`).
- **One PR at a time, branched off current `main`, no parallel Lovable edits** while a
  Claude Code PR is open. Lovable also commits to `main`.
- **Never use "Sacramento Senior Care"** as the directory's brand (separate partner
  business). Listing its facilities is fine.
- Before changing a URL: add a 301 in `public/_redirects` above the SPA catch-all.

## Keeping this map current

Update the relevant file in the same PR whenever you add a route, table, column, edge
function, redirect, schema type, or change the lead flow. Change the "Last verified"
line when you re-check live state.
