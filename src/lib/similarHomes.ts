import { cityNameToSlug } from '../data/cities';
import { locations } from '../data/locations';
import type { Facility } from '../types/facility';
import { nearestCities } from './nearbyCities';

/** Six residents is California's line between a small home and a larger one. */
const isSmallHome = (f: Facility): boolean =>
  f.capacity !== undefined && Number.isFinite(f.capacity) && f.capacity <= 6;

const byZipThenName = (a: Facility, b: Facility) =>
  a.zip.localeCompare(b.zip) || a.name.localeCompare(b.name);

const HOMES_BY_CITY = new Map<string, Facility[]>();
for (const f of [...locations].sort(byZipThenName)) {
  const slug = cityNameToSlug(f.city);
  const homes = HOMES_BY_CITY.get(slug);
  if (homes) homes.push(f);
  else HOMES_BY_CITY.set(slug, [f]);
}

/**
 * Homes a family looking at `home` would also consider: same city and same size
 * first, then the rest of the city, then the closest cities.
 *
 * Within a city the list is a ring sorted by ZIP: each home shows the ones right
 * after it and the last wraps to the first. That keeps suggestions close by, and
 * spreads links evenly instead of sending every profile's links to the same few.
 */
export const similarHomes = (home: Facility, max = 6): Facility[] => {
  const slug = cityNameToSlug(home.city);
  const cityHomes = HOMES_BY_CITY.get(slug) ?? [];
  const position = cityHomes.findIndex(f => f.id === home.id);
  const ring = [...cityHomes.slice(position + 1), ...cityHomes.slice(0, Math.max(position, 0))];
  const small = isSmallHome(home);
  const sameSizeFirst = (homes: Facility[]) => [
    ...homes.filter(f => isSmallHome(f) === small),
    ...homes.filter(f => isSmallHome(f) !== small),
  ];

  const picks = sameSizeFirst(ring).slice(0, max);
  if (picks.length < max) {
    for (const city of nearestCities(slug, 5)) {
      picks.push(...sameSizeFirst(HOMES_BY_CITY.get(city.slug) ?? []));
      if (picks.length >= max) break;
    }
  }
  return picks.slice(0, max);
};
