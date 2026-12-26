
import { getAllLocations } from '../data/locations';
import { CITIES, cityNameToSlug } from '../data/cities';
import { SITE_URL } from '../lib/constants';

export const generateSitemap = () => {
  const baseUrl = SITE_URL;

  // No <lastmod>: it used to be the build date on every URL, which tells Google
  // all pages changed on every deploy. Add it back only with real per-page dates.

  // Static pages with their priorities and change frequencies.
  // /communities is the hub that points to every city page — given its
  // outsized role in internal linking, it sits at 0.9 alongside /locations.
  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'weekly' },
    { url: 'about', priority: '0.8', changefreq: 'monthly' },
    { url: 'communities', priority: '0.9', changefreq: 'weekly' },
    { url: 'locations', priority: '0.9', changefreq: 'weekly' },
    { url: 'assisted-living', priority: '0.8', changefreq: 'monthly' },
    { url: 'board-and-care-homes', priority: '0.8', changefreq: 'weekly' },
    { url: 'guides', priority: '0.7', changefreq: 'monthly' },
    { url: 'memory-care', priority: '0.8', changefreq: 'monthly' },
    { url: 'contact', priority: '0.7', changefreq: 'monthly' },
  ];

  // Dynamic location pages
  const locations = getAllLocations();
  const locationPages = locations.map(location => ({
    url: location.id,
    priority: '0.7',
    changefreq: 'monthly',
  }));

  // City × care-type pages. Every Tier-1 city gets an assisted-living page;
  // cities with at least one community get higher priority because they have
  // unique indexable inventory. Cities with no listings still render
  // (graceful empty state) and get a lower priority so they don't outrank
  // populated pages.
  //
  // /senior-living/:city is deliberately NOT emitted — those URLs are 301'd to
  // their assisted-living equivalent (see public/_redirects). A sitemap must
  // only list canonical, indexable URLs; listing a redirect wastes crawl
  // budget and contradicts the redirect.
  const slugsWithData = new Set(locations.map(f => cityNameToSlug(f.city)));
  const slugsWithBoardAndCare = new Set(
    locations
      .filter(f => f.care_types.includes('board_and_care'))
      .map(f => cityNameToSlug(f.city)),
  );
  const cityCareTypePages = CITIES.flatMap(city => {
    const populated = slugsWithData.has(city.slug);
    const priority = populated ? '0.85' : '0.5';
    const pages = [
      { url: `assisted-living/${city.slug}`, priority, changefreq: 'weekly' },
    ];
    // Board & care homes route — only emit when the city has at least one
    // small RCFE; emitting empty board-and-care pages would just dilute crawl.
    if (slugsWithBoardAndCare.has(city.slug)) {
      pages.push({
        url: `board-and-care-homes/${city.slug}`,
        priority: '0.8',
        changefreq: 'weekly',
      });
    }
    return pages;
  });

  // Editorial guide and resource pages. Priority 0.7 — these are strong
  // informational content that funnel internal-link authority into the
  // city × care-type money pages, not destinations in their own right.
  const guidePages = [
    { url: 'guides/assisted-living-vs-memory-care', priority: '0.7', changefreq: 'monthly' },
    { url: 'guides/what-is-an-rcfe', priority: '0.7', changefreq: 'monthly' },
    { url: 'guides/check-assisted-living-license', priority: '0.7', changefreq: 'monthly' },
    { url: 'guides/board-and-care-vs-assisted-living', priority: '0.7', changefreq: 'monthly' },
    { url: 'resources/medi-cal-and-assisted-living', priority: '0.7', changefreq: 'monthly' },
  ];

  // Combine all pages
  const allPages = [...staticPages, ...guidePages, ...cityCareTypePages, ...locationPages];

  // Generate XML sitemap
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages.map(page => `  <url>
    <loc>${baseUrl}/${page.url}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  return sitemap;
};
