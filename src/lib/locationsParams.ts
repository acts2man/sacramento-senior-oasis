import { findCityBySlug } from '../data/cities';

/** Query parameters added by ads, email and social tools. They never change the page. */
const TRACKING_PARAM = /^(utm_.+|gclid|gbraid|wbraid|gad_.+|dclid|fbclid|msclkid|ttclid|mc_cid|mc_eid|_ga|_gl)$/i;

/**
 * True when a /locations URL carries anything other than tracking tags, i.e. a
 * search, filter or sort. Those views stay out of the index. Unknown parameters
 * count as filters so a new one can't leak indexable duplicates.
 */
export const hasNonTrackingParams = (search: string): boolean =>
  Array.from(new URLSearchParams(search).keys()).some(k => !TRACKING_PARAM.test(k));

/**
 * Old links used ?filter=, ?area= and ?q=, which the page never read, so
 * visitors landed on the full unfiltered list. Google has crawled several.
 * Returns where such a URL should go, or null when there is nothing to fix.
 */
export const legacyLocationsRedirect = (search: string): string | null => {
  const params = new URLSearchParams(search);
  const area = params.get('area');
  const filter = params.get('filter');
  const q = params.get('q');
  if (area === null && filter === null && q === null) return null;

  if (area && findCityBySlug(area)) return `/assisted-living/${area}`;

  params.delete('area');
  params.delete('filter');
  params.delete('q');
  // Every listing is assisted living, so filter=assisted-living is the full list.
  if (filter === 'memory-care' && !params.has('care_type')) params.set('care_type', 'memory_care');
  if (q && !params.has('search')) params.set('search', q);
  const qs = params.toString();
  return qs ? `/locations?${qs}` : '/locations';
};
