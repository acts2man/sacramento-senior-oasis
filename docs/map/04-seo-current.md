# 04 — SEO as it is today

Measured 2026-12-16. Rankings/backlinks from DataForSEO (US, Google, national index —
local Sacramento SERPs differ; see note in §6).

## 1. How head tags are produced

- `index.html` is the shell for **every** URL. It carries the homepage `<title>` and the
  sitewide `og:*` / `twitter:*` tags. It must **never** contain a canonical or a meta
  description (both used to, and broke every URL — see the comment in `SEO.tsx`).
- `src/components/SEO.tsx` is the **only** place a page sets title, description,
  keywords, robots and canonical. Brand suffix ` | ${BRAND_NAME}` is appended unless
  `appendBrand={false}` or the title already contains the brand.
- `src/components/JsonLd.tsx` + builders in `src/lib/schema/builders.ts`.
- Lovable's "Update site info for publish" panel rewrites `index.html`'s title and OG
  tags and has corrupted them before (commit `ed663f7`). Check `index.html` after any
  Lovable publish.

## 2. Per-template status

| Template | Title pattern | Canonical | JSON-LD | Notes |
|---|---|---|---|---|
| Home `/` | `Assisted Living in Sacramento \| {BRAND}` | self | Organization, WebSite (SearchAction), ItemList (featured), Breadcrumb | Thin: ~426 words carrying many keywords (earlier audit) |
| City AL `/assisted-living/:city` | `Assisted Living in {City}, CA — Compare {N} Facilities & Costs` | self; pages 2+ self-canonical | Breadcrumb, ItemList (page items), FAQPage (page 1) | The money template. 24/page |
| City B&C `/board-and-care-homes/:city` | `Board & Care Homes in {City}, CA — {N} Licensed Small RCFEs` | self | same | Only in sitemap when inventory exists |
| Facility `/:id` | curated: override in `seoUtils.ts`; imported: `{Name} - Senior Living in {City}, CA \| {BRAND}` | self | LodgingBusiness (`additionalType: AssistedLiving`), Breadcrumb | No phone, no priceRange unless owner-verified |
| Guides/resources | e.g. `What Is an RCFE? California's Senior Care License Explained` | self | Article, Breadcrumb, FAQPage | 4 pages total |
| `/communities` | `Senior Care Communities Across the Sacramento Metro \| {BRAND}` | self | Breadcrumb, ItemList (all 766) | Main hub |
| `/locations` | generic | self; `?search=` → `noindex,follow` | ItemList (all), Breadcrumb | |
| `/assisted-living`, `/memory-care` | care-type overviews | self | ItemList, Breadcrumb | |
| About/Contact | `generatePageSEO` | self | Article / Organization+ContactPoint | |

Sitemap: `public/sitemap.xml`, 816 URLs (static + 4 guides + city pages + 766 facility
pages), regenerated each build. `robots.txt` allows all and points at the sitemap; the
`Disallow: /locations?*search=` lines are staged but commented out on purpose (read
the file before touching).

Redirects (`public/_redirects`): `/senior-living/*` → `/assisted-living/:splat` 301,
then SPA catch-all. No `www`/apex rule in the repo (handled by Netlify domain settings
*(unverified)*).

## 3. Known technical SEO defects (verified in code)

1. **Client-side rendering only.** Pre-JS, every URL returns the same ~2.8 KB shell:
   homepage title, no description, no H1, no body text, one link, no JSON-LD. Google
   renders JS on a second pass, but slowly; Bing, social and AI crawlers mostly don't.
   Fix options are scoped in `docs/prerendering-scope.md` (Netlify Prerender extension
   recommended as step one; SSG/Astro later).
2. **Soft 404s.** Unknown URLs render `NotFound` with HTTP 200. The "Location not
   found" view sets no `noindex`.
3. **Breadcrumbs point at pages that don't exist.** Guide pages link (visibly and in
   BreadcrumbList) to `/guides` and `/resources`, which are not routes.
4. **WebSite SearchAction is wrong.** Target is `/locations?q=…` but the page reads
   `?search=`.
5. **Broken image references in schema/meta.** Organization `logo` and Article `image`
   use `/og/default.png`, which does not exist in `public/`. `SEO.tsx` defaults
   `og:image` to the relative `/placeholder.svg` (needs an absolute 1200×630 image).
6. **`/admin` and `/login` have no `noindex`.**
7. **`<meta name="keywords">`** is emitted everywhere. Google ignores it; harmless but
   don't spend effort on it.
8. **Facility `LodgingBusiness` uses `additionalType: ['AssistedLiving']`,** which is
   not a schema.org type. Prefer `@type: ["LodgingBusiness", "LocalBusiness"]` or a
   valid URL in `additionalType`.

9. **One 1.88 MB JavaScript bundle** (427 KB gzipped, measured 2026-12-16): all 766
   facility records, the admin app and charting load on every page. Hurts LCP/INP on
   phones. Code-split admin and per-route data before adding more inventory.

### Update 2026-12-26

- Fixed in code: item 4 (SearchAction now uses `?search=`), item 5 (logo and share image are
  absolute URLs to files that exist), item 6 (`noindex` on `/login` and `/admin`), item 8.
- Facility pages used to render "Location not found" + `noindex` on their first paint because the
  record was loaded in an effect. They now resolve during render. Keep it that way before
  turning on any prerenderer, or it can cache the wrong state.
- `/locations`: old `?filter=`, `?area=` and `?q=` links redirect to a working view, and URLs with
  only tracking tags (utm, gclid...) stay indexable with the clean canonical. See
  `src/lib/locationsParams.ts`.
- Sitemap no longer emits `<lastmod>` (it was the build date on all URLs).
- "License-verified" is not used as a claim about every listing: licences change after the roster
  export. The roster is the state's list of 2026-12-20: 997 listings, all with a matched licence.
  Seven curated homes show no licence because the state closed theirs in 2025; five have a new
  operator and name, held in `EXCLUDED_LICENSES` until Troy confirms. Refresh it every month or so
  with `scripts/refresh-roster.mjs`, then add 301s for renamed homes and 404s for closed ones.
- Two homes were renamed to their licensed names (Troy, 2026-12-26) and their old URLs 301 to the
  new ones: `bella-villa` and `love-and-serenity-of-vintage-park`. `love-and-serenity-iii` was
  removed and returns a 404. The one Tracy home (outside the area) and its city pages were removed
  the same day; its licence is in `EXCLUDED_LICENSES` in the importer. See `public/_redirects`.
- **Prerender is on** (Netlify extension, 2026-12-26, "Skip user-agents supporting JavaScript" off).
  Google, Bing, Apple, AI and social crawlers get the finished page; visitors still get the app.
  Check with a Googlebot user agent and look for the `x-prerendered` response header. This closes
  item 1 for crawlers. Item 2 is partly open: unknown URLs still return 200, now with `noindex`.
- Facility profiles do not show citation or complaint counts for the home, only a link to its state
  record. Troy decided this on 2026-12-26; don't add counts without asking. Titles read
  "Name, City: Size & License Details" unless `customLocationSEO` sets one. Shown names come from
  `displayName` in the importer; URLs still come from the roster's spelling, so they do not move.

## 4. Internal linking today

- Global nav: Home, About, Assisted Living, Memory Care, Contact, a Communities dropdown
  (top cities by inventory + Sacramento board & care). The footer links the four family
  guides, their hub and the top 10 cities on every page.
- Homepage links to featured communities, care types and cities. The assisted living and board &
  care cards open the **Sacramento** pages, so each phrase points at one URL.
- `/communities` hub links every populated city.
- `/board-and-care-homes` hub links every city with small homes. It targets the region; "in
  Sacramento" belongs to `/board-and-care-homes/sacramento`. Menus and the footer link the hub.
- `/guides` hub lists all five guides and is their breadcrumb parent, including the Medi-Cal page
  under `/resources`.
- Every home licensed for six or fewer is tagged board & care: by the importer for roster
  records, and in `src/data/locations.ts` for curated ones.
- City pages link to facilities (paged), the six closest cities that have listings of that type
  (`src/lib/nearbyCities.ts`), the other care-type variant, `/contact` and the four guides.
- Guides link to each other and to 5–8 city pages.
- Facility pages: the breadcrumb (visible and schema) goes Home → Assisted Living → city → home.
  Each links to its city pages, the guides, and six similar homes (`src/lib/similarHomes.ts`):
  same city and size first, then the rest of the city, then the closest cities. Links are spread
  evenly: a typical home is linked from six other profiles, and no home from more than 12.
  "Featured communities" is a separate block with the same three partners on every page.
- Adding a city: give it coordinates in `nearbyCities.ts`, or it is left out of nearby lists.
- Guide links live in one list, `src/lib/guideLinks.ts`.
- Pre-JS the link graph is invisible (finding 1), so the sitemap is the main discovery
  path.

## 5. Content inventory

- 4 long-form guides (RCFE, AL vs memory care, board & care vs AL, Medi-Cal).
- 23 city records with short descriptions; hospitals listed only where certain.
- 23 curated facility descriptions; 896 imported records with generated, fact-only
  descriptions from CCLD data (name, address, capacity, licence date).
- No cost-of-care pages (blocked on a cited cost source), no comparison pages, no
  Spanish section, no neighborhood pages yet.

## 6. Rankings and authority (DataForSEO, 2026-12-16)

- **335 ranking keywords**: 2 at #1, 5 at #2–3, 5 at #4–10, 19 at #11–20, 50 at
  #21–30, the rest deeper. 270 are new since the last snapshot. Est. traffic value
  ~151/mo (national model).
- Biggest volume terms (volume · position · URL):
  - assisted living facilities in sacramento · 1,000 · #25 · `/`
  - sacramento assisted living · 1,000 · #23 · `/`
  - assisted living sacramento california · 1,000 · #34 · `/`
  - assisted living facility sacramento ca · 1,000 · #63 · `/assisted-living/sacramento`
  - senior care home / care home for seniors / elderly care home · 1,600–2,900 · #14–17 · `/locations`
  - rcfe meaning · 1,000 · #38 · `/guides/what-is-an-rcfe` (retitled "RCFE Meaning" 2026-12-26)
  - Facility-name queries (Terraces of Roseville, Revere Court, Prairie City Landing,
    Oakmont of Roseville, Rose Arbor Village…) · 1,000–1,300 · #19–37 · facility pages
  - Elverta queries · 6,600 · #16–30 · `/assisted-living/elverta` (place-name intent,
    low value)
- **Cannibalisation pattern:** head terms ("assisted living sacramento…") land on `/`
  instead of `/assisted-living/sacramento`. Same pattern Elk Grove had (fixed Aug 2026
  by de-optimising one facility page, see `CITY_ROLLUP_LINKS`).
- **Backlinks:** 265 backlinks from 139 referring domains (123 main domains), 26
  nofollow domains. DataForSEO rank 185, spam score of links 33 and target 48 — many
  links come from low-quality `.online`/`.shop` sites (likely legacy from before the
  current owner). No meaningful local/authority links yet.
- Earlier project notes: anchor keyword "assisted living sacramento" ~1,300/mo; also
  roseville 880, senior living sacramento 720 (low competition), elk grove 480, auburn
  480, folsom 260. Memory-care volume is thin — treat it as a section, not a matrix.
  Localized Sacramento SERPs are dominated by individual operators, not national
  aggregators, and differ from national data.

### Search Console, US, 2026-09-25 to 2026-12-24

1,144 clicks, 89.3K impressions, average position 24.2. 957 pages indexed, 75 not indexed, so
indexing is not the bottleneck; ranking is. City pages (`/assisted-living/*`): 6,690 impressions,
2 clicks, average position 49.9. For queries containing "assisted living sacramento", `/`
averages 49.8 and `/assisted-living/sacramento` 52.5. This is much deeper than the DataForSEO
national estimate above (#23 to #25). The clicks we can see come mostly from facility names.
The Pages table only accounts for 137 of the 1,144 clicks, so treat page-level clicks as partial.
