# 05 — SEO playbook: how it should work

The rules below are what every change is checked against. They follow Google Search
Central guidance first, project strategy (PROJECT.md §2) second. Where this conflicts
with PROJECT.md on a fact about the live site (e.g. facility URLs), the live site wins
until a migration with 301s is planned.

## 1. Strategy in one paragraph

We cannot out-authority A Place for Mom or Caring.com on the national index. We win
with (a) one strong, clearly-targeted page per **city × care type**, (b) licence
transparency on every facility page (CCLD data the big sites hide), (c) the board &
care (6-bed RCFE) niche, (d) facility-name searches, and (e) decision-stage guides
that answer real questions and push authority to the city pages. Everything is
YMYL: accuracy and sourcing beat volume.

## 2. Keyword → URL ownership (one URL per intent)

Each search intent gets exactly one owner URL. Other pages link *to* the owner with
descriptive anchors; they do not target its terms in their own title/H1.

| Intent | Example queries | Owner URL |
|---|---|---|
| Metro head term | assisted living sacramento; assisted living facilities in sacramento; sacramento assisted living | `/assisted-living/sacramento` (today `/` is ranking — see §8 task 2) |
| Brand / navigational | {brand}, sacramento elderly care | `/` |
| City × assisted living | assisted living roseville / elk grove / folsom / citrus heights… | `/assisted-living/{city}` |
| City × board & care | board and care homes {city}; rcfe {city}; residential care home {city} | `/board-and-care-homes/{city}` |
| Senior living (broad) | senior living sacramento (720/mo, low competition) | `/assisted-living/sacramento` today; a dedicated page only when it would list genuinely different communities (no duplicate templates — see the `/senior-living` 301 history) |
| Memory care | memory care sacramento | `/memory-care` (section, not a city matrix, until real memory-care data exists) |
| Facility name | {facility name}, {facility} reviews / cost | `/{facility-id}` |
| Definitions / comparisons | what is an rcfe; assisted living vs memory care | `/guides/{slug}` |
| Payment / benefits | does medi-cal pay for assisted living; VA aid and attendance sacramento | `/resources/{slug}` |
| Generic "care home for seniors" | senior care home; elderly care home | `/locations` currently ranks; acceptable, or move to `/communities` hub |

Before targeting a new keyword: check which of our URLs already ranks for it
(DataForSEO `ranked_keywords` filtered by keyword). If it's the wrong URL, fix the
owner page and de-optimise the wrong one; don't create a third.

## 3. Meta tags — rules

- **Title:** unique per URL, ≤ ~60 characters visible, primary term first, city + "CA"
  for local pages, honest counts from data (`{N} Facilities`). Brand suffix only where
  it fits; long-tail templates use `appendBrand={false}`.
- **Meta description:** unique, 140–160 chars, states what's on the page + the
  differentiator (licence-verified, free advisor). Generated from data, never a
  generic sitewide string.
- **Canonical:** always absolute and self-referencing for indexable pages. Paginated
  pages 2+ self-canonical (not to page 1). Never put a canonical in `index.html`.
- **Robots:** `noindex,follow` for search results, admin, login, thin/empty states
  that shouldn't rank. Keep the page crawlable so the noindex is seen.
- **OG/Twitter:** absolute 1200×630 image per template (city/facility images where
  real; otherwise a branded default that actually exists).
- **H1:** one per page, matches the title's primary term in natural language.
- Keywords meta: ignore (Google doesn't use it).

## 4. Structured data — rules

Only mark up what is visible on the page and true.

| Page | Types |
|---|---|
| Home | Organization (logo that exists, `sameAs` real profiles, contactPoint with the directory line), WebSite with a SearchAction whose URL param matches the page |
| City pages | BreadcrumbList, ItemList of facility URLs, FAQPage for on-page FAQs |
| Facility | LocalBusiness-family type with PostalAddress; geo only if real; **no telephone**; no rating/review markup unless reviews are real and on-page; priceRange only when owner-verified |
| Guides/resources | Article with author (a real person with credentials is better for YMYL than the org), datePublished/dateModified, Breadcrumb that points at **existing** URLs, FAQPage when FAQs are on-page |

Validate with the Rich Results Test and validator.schema.org on any template change.
Note Google shows FAQ rich results only for authoritative government/health sites now;
FAQPage markup is still fine but don't expect the SERP feature.

## 5. Content — rules

- 8th-grade reading level, calm, direct, no fake urgency, no invented testimonials.
- Every number has a source and year (CDSS/CCLD, Genworth/CareScout, Medi-Cal/DHCS,
  VA, Alzheimer's Association, AARP). No source → no number.
- City pages need real local substance beyond the list: counts and licence mix from
  our data, local hospitals (only if certain), Area 4 Agency on Aging / county
  resources, what board & care vs larger AL looks like in that city, FAQs from real
  questions. Avoid swapped-city boilerplate (doorway-page risk).
- Facility pages: CCLD facts (licence #, status, capacity, effective date), link to the
  CCLD record, honest "not owner-verified" disclaimer, category-level RCFE content
  clearly labelled as such. Owner data replaces defaults only when verified.
- Show who wrote and reviewed guides, and when they were last updated.
- Build order follows real keyword volume, not guesses.

## 6. Internal linking — rules

Every indexable page must be reachable in ≤ 3 clicks from `/` and linked from at least
one relevant hub. When adding a page, update in the same PR: nav/hub entries,
breadcrumbs, sitemap generator, and contextual links from related pages.

Target link graph:

```
/ ──► /communities (hub) ──► /assisted-living/{city} ◄──► /board-and-care-homes/{city}
│                                  │   ▲                          │
│                                  ▼   │ "Back to {City}" + breadcrumb
├──► /guides (hub, to build) ──► /guides/{slug} ── contextual ──► city pages
├──► /resources (hub, to build) ─► /resources/{slug}
└──► featured facilities          /{facility-id} ──► same-city facilities (3–6),
                                                     its city page, relevant guide
```

Specific rules:
- Facility breadcrumb: Home → {Care type} → {City} → Facility (not → `/locations`).
- Facility "Similar communities": same city first, same size/care type, then nearby
  cities. Never the same three partners everywhere.
- Anchor text: descriptive and varied ("assisted living in Roseville", "board and care
  homes in Elk Grove"), never "click here"; don't use the exact same anchor sitewide.
- Guides link to the 3–8 most relevant city pages and to each other.
- Header or footer links to the guides hub.
- Pre-JS, internal links don't exist (CSR). Until prerendering ships, the sitemap is
  the discovery mechanism — keep it complete and canonical-only.

## 7. Backlinks — rules

- Earn local, relevant links: Area 4 Agency on Aging, Sacramento/Placer county senior
  resource lists, hospital discharge-planner resource pages, elder-law and estate
  attorneys, senior centers, churches' care ministries, Alzheimer's Association
  chapter resources, local news on licence-transparency data stories.
- Linkable assets: the licence-status data (e.g. "facilities on probation by city",
  updated quarterly from CCLD), a cost-of-care page with cited figures, discharge
  planner checklists.
- Listings: Google Business Profile (if eligible as a service), Bing Places, BBB,
  Chamber of Commerce, Nextdoor business.
- Never buy links, swap links at scale, or use PBNs. Disavow only for a manual action
  or a clear spam attack; the existing low-quality `.online`/`.shop` links are
  generally ignored by Google.
- Directory ↔ Keystone: contextual followed links are fine; avoid sitewide footer
  cross-links.

## 8. Prioritised SEO backlog (as of 2026-12-16)

1. **Prerender** the directory (Netlify Prerender extension → later SSG). Biggest lever.
2. **Fix head-term cannibalisation:** make `/assisted-living/sacramento` the clear
   owner of "assisted living sacramento" (stronger title/H1/intro, link to it with that
   anchor from `/`, guides, nav) and keep `/` brand + broad.
3. **Facility page linking:** breadcrumb via city, same-city "similar communities",
   link to city page and one guide. Affects 766 URLs.
4. **Create `/guides` and `/resources` hubs**, add them to header/footer and sitemap.
5. Fix schema defects: SearchAction param, missing `/og/default.png`, absolute OG
   image, `additionalType`, `noindex` on admin/login and the not-found view.
6. Thicken the homepage and top city pages (Sacramento, Roseville, Elk Grove, Citrus
   Heights, Carmichael, Folsom) with local, sourced content.
7. Cost-of-care page once a cited Genworth/CareScout figure is wired into
   `SACRAMENTO_REGIONAL_COST`.
8. Make Google see one brand name everywhere: **Sacramento Assisted Living Directory** (confirmed 2026-12-16). Check GBP, social profiles and citations use it too.
9. Local link building per §7.

## 9. New-page checklist (copy into the PR)

- [ ] Route added in `src/App.tsx`; URL is a subfolder path, lowercase, hyphenated
- [ ] `<SEO>` with unique title, description, absolute self canonical
- [ ] JSON-LD per §4; validated
- [ ] One H1; breadcrumbs (visible + schema) to existing URLs only
- [ ] Added to `sitemapGenerator.ts` (indexable pages only)
- [ ] Linked from its hub, nav/footer if appropriate, and ≥ 2 contextual pages
- [ ] Owner URL for its target keyword checked (§2) — no cannibalisation
- [ ] Every fact sourced; no invented numbers, phones, amenities or reviews
- [ ] Content is in the bundle (no client fetch for indexable content)
- [ ] `npm run build` passes (licence gate + sitemap); checked in dev with console clear
- [ ] This `docs/map/` updated
