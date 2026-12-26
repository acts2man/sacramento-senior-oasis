# 01 — Directory codebase map

Repo: `acts2man/sacramento-senior-oasis` · Deploy: Netlify, auto-deploys `main` ·
Lovable also edits and commits to `main`.

## 1. Stack and build

| Piece | What | Where |
|---|---|---|
| Framework | Vite 5 + React 18 + TypeScript, SWC | `vite.config.ts`, `package.json` |
| Routing | React Router 6, `BrowserRouter` | `src/App.tsx` |
| Head tags | `react-helmet-async` | `src/components/SEO.tsx`, `src/components/JsonLd.tsx` |
| UI | Tailwind + shadcn/ui (Radix) | `src/components/ui/`, `tailwind.config.ts` |
| Backend client | `@supabase/supabase-js`, **hardcoded** to `egkijquraggcubnhwfho` | `src/integrations/supabase/client.ts` |
| Rendering | Client-side only. No SSR, no prerender. One `index.html` for every URL | `public/_redirects` (`/* /index.html 200`) |
| Hosting config | No `netlify.toml`. Redirects live in `public/_redirects` | |

`.env` and `supabase/config.toml` still point at the **old Lovable Cloud project**
`wpteorrcrpezpngpmzcn`. Nothing in the app reads `.env` for Supabase; the client file
says so on purpose. Don't "fix" the client back to env vars — Lovable regenerates `.env`.

### Build-time plugins (`vite.config.ts`)

1. **`licenseGatePlugin`** — reads `assisted-living-sacramento-area.csv` (CCLD roster)
   and runs `auditLicenseClaims` (`src/utils/licenseAudit.ts`). **The build fails** if any
   facility shows a licence number not on the roster or whose roster address disagrees.
   It also fails if a listed licence is closed on the roster.
2. **`sitemapPlugin`** — writes `public/sitemap.xml` from `src/utils/sitemapGenerator.ts`
   on every build. Never hand-edit the sitemap.
3. `componentTagger` (Lovable) in dev only.

### Commands

```sh
npm run dev           # :8080
npm run build         # runs licence gate + sitemap, must pass before any PR
npm run test:matcher  # node --test scripts/*.test.mjs (CDSS matcher, lead classification/grouping/sorting)
node scripts/refresh-roster.mjs <state export.csv>   # replaces the roster CSV; steps are in the script
node scripts/build-city-facts.mjs <state export.csv> <YYYY-MM-DD>   # after import-cdss.mjs: city inspection totals
node scripts/build-inspections.mjs <state export.csv>   # after import-cdss.mjs: each home's visits, citations, complaints
npm run import:cdss   # regenerates src/data/imported.generated.ts from the CSV
```

`scripts/lead-classification.test.mjs` needs `LEAD_TEST_DATABASE_URL` pointing at a
throwaway local Postgres (see `AGENTS.md`).

## 2. Routes (`src/App.tsx`)

| URL | Component | Indexable | Notes |
|---|---|---|---|
| `/` | `pages/Index.tsx` | yes | Title must stay byte-identical to `index.html` `<title>` |
| `/communities` | `pages/Communities.tsx` | yes | Hub: every city grouped by county |
| `/locations` | `pages/Locations.tsx` | yes; `?search=` → `noindex,follow` | Full list + on-site search |
| `/assisted-living` | `pages/AssistedLiving.tsx` | yes | Care-type overview |
| `/memory-care` | `pages/MemoryCare.tsx` | yes | Lists facilities tagged `memory_care` — only curated records carry it today |
| `/assisted-living/:citySlug` (+ `/page/:n`) | `pages/CityListing.tsx` mode `assisted_living` | yes | Money pages. 24 per page. Page one adds size, ZIP, inspection, cost and public-help sections (`components/city/CityFacts.tsx`, `data/cityGuides.ts`, `data/localHelp.ts`) |
| `/board-and-care-homes/:citySlug` (+ `/page/:n`) | `CityListing` mode `board_and_care` | yes | Only emitted in sitemap if city has board & care inventory |
| `/senior-living/:citySlug` | redirect | no | 301 → `/assisted-living/:citySlug` (`_redirects` + client `Navigate`) |
| `/guides/assisted-living-vs-memory-care` | `AssistedLivingVsMemoryCareGuide` | yes | via `GuideArticle` |
| `/guides/what-is-an-rcfe` | `WhatIsAnRcfeGuide` | yes | |
| `/guides/check-assisted-living-license` | `CheckLicenseGuide` | yes | Profiles link to it and to the state's own record (`src/lib/stateLicense.ts`) |
| `/guides/board-and-care-vs-assisted-living` | `BoardAndCareVsAssistedLivingGuide` | yes | |
| `/resources/medi-cal-and-assisted-living` | `MediCalAndAssistedLivingGuide` | yes | |
| `/about`, `/contact` | | yes | Contact has the main `InquiryForm` |
| `/login`, `/admin/*` | `pages/admin/*` | should be no (no noindex set) | Admin gated by `has_role(uid,'admin')` RPC |
| `/:id` | `pages/LocationDetail.tsx` | yes | **Facility pages live at the root**, e.g. `/a-bright-future-antelope`, not `/communities/:slug` as PROJECT.md §3 proposes. Do not move without 301s for all 766 |
| `*` | `NotFound` | — | SPA 404 returns HTTP 200 (soft 404) |

**Not routes:** `/guides` and `/resources` index pages do not exist, but
`GuideArticle` breadcrumbs (visible and JSON-LD) link to them → they hit the 404.

Admin sub-routes `communities`, `communications`, `analytics`, `settings` are
`ComingSoon` placeholders.

## 3. Data layer — facilities are static, in the bundle

Facility data is **not** in Supabase. It is TypeScript compiled into the JS bundle.

```
assisted-living-sacramento-area.csv   (CCLD roster export, source of truth for licences)
        │  node scripts/import-cdss.mjs
        ▼
src/data/imported.generated.ts        IMPORTED_FACILITIES (976) + LICENSE_ENRICHMENT   ← never hand-edit
src/data/curated.ts                   CURATED_FACILITIES (16, hand-written, photos, 3 partners)
        │
        ▼
src/data/locations.ts                 locations = [...enrichedCurated, ...IMPORTED]  → 766
        │
        ├─ src/lib/cityInventory.ts   counts per city, top cities, county grouping, care sub-counts
        ├─ src/utils/sitemapGenerator.ts
        └─ every page
src/data/cities.ts                    23 city records: name, slug, county, description, nearbyHospitals
```

- **Type:** `src/types/facility.ts`. Note the deliberately absent `telephone`, and the
  `owner_*` fields reserved for a future owner portal (presence = verified by owner).
- **Inventory by city (766 total):** Sacramento 213, Roseville 130, Elk Grove 95,
  Citrus Heights 78, Carmichael 78, Fair Oaks 52, Orangevale 43, Folsom 28, Antelope 18,
  Rancho Cordova 12, North Highlands 8, Galt 3, Elverta 3, Auburn/Gold River/Rio Linda/
  Tracy/Wilton 1 each.
- **City pages with zero inventory** (render an empty state): Rocklin, El Dorado Hills,
  West Sacramento, Davis, Lincoln.
- `care_types`: every record has `assisted_living`; ~648 imported carry `board_and_care`
  (capacity ≤ 6); no imported record carries `memory_care`.
- Facility id = URL slug. Imported ids are `name-city` kebab-case. Ids are permanent URLs.
- Cost data: `src/lib/communityContent.ts` `SACRAMENTO_REGIONAL_COST` is **intentionally
  empty** until a cited Genworth/CareScout figure is wired in. Never guess a number.
- Licence badge logic is centralised in `src/lib/licenseBadge.ts` (no status → no badge;
  probation always warning-styled).

## 4. Key components

| Component | Used on | Job |
|---|---|---|
| `SEO.tsx` | every page | Only place a title/description/canonical/robots tag may be set |
| `JsonLd.tsx` | every page | Emits one `<script type="application/ld+json">`, escapes `<` |
| `lib/schema/builders.ts` | pages | Organization, WebSite, LodgingBusiness, ItemList, BreadcrumbList, Article, FAQPage |
| `utils/seoUtils.ts` | LocationDetail, About, Contact, Locations | Per-facility title/description overrides (23 curated), `CITY_ROLLUP_LINKS`, generic page SEO |
| `InquiryForm.tsx` | Contact, CityListing, LocationDetail | Lead capture → `leads` insert → `notify-lead` invoke |
| `ClaimListingDialog.tsx` (via `community/DisclaimerAndClaim.tsx`) | LocationDetail | Owner claim → `claim_requests` insert → `notify-claim` invoke |
| `Header.tsx`, `CommunitiesNavDropdown.tsx`, `Footer.tsx` | every page | Global nav: Home, About, Assisted Living, Memory Care, Contact, Communities dropdown (top cities by inventory), footer popular cities |
| `home/*` | Index | Hero, trust band, how-it-works, featured communities, browse by care type/city, advisor CTA |
| `community/CostGuidance.tsx`, `TypicalCareServices.tsx` | LocationDetail | Category-level (RCFE program) content, not per-home claims |
| `GuideArticle.tsx` | 4 guides | Shared long-form layout, Article + Breadcrumb + FAQ schema |

**Dead code:** `ContactSection.tsx` (uses `@emailjs/browser`, which is not even
installed — `npm ls` reports it unmet), `CareRecommendationsSection.tsx`. The static
Netlify `contact` form in `index.html` is no longer what the site submits to.

## 5. Lead capture (directory side)

1. Visitor fills `InquiryForm` (honeypot + 3-second timer spam guard, zod validation).
2. Browser inserts into `public.leads` with the anon key. Fields: name, email, phone,
   relationship, care_type, move_in_timeline, budget_range, message,
   inquiry_for_community(+_id), inquiry_for_city, source_page, status `new`.
3. DB trigger `classify_lead` sets `lead_type` (real_lead / solicitation / needs_review).
4. Browser invokes edge function `notify-lead` → would check `should_notify_lead` RPC,
   email the team + the family via Resend, then forward to Keystone's
   `PLACEMENT_INGEST_URL` with `x-ingest-secret`. **Currently 404 — see README finding 1.**
5. Admin reads leads at `/admin/leads` (grouping: `src/lib/leadGrouping.mjs`, sorting:
   `src/lib/leadSorting.mjs`, realtime channel in `AdminLayout`).

The repo copy of `supabase/functions/holly-intake/index.ts` is **stale**: it inserts
into `leads`. The deployed v5 writes to `voice_leads` with the service role. Treat the
deployed code as the truth (see `02-database.md`).
