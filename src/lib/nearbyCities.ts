import { CITIES, type City } from '../data/cities';

/**
 * Approximate city-centre coordinates, used only to rank which cities are close
 * to each other. Never shown to visitors and never used in schema.
 *
 * Kept apart from src/data/cities.ts because the importer rewrites part of that
 * file. A city with no entry here is simply left out of "nearby" lists.
 */
const CITY_CENTRES: Record<string, [lat: number, lng: number]> = {
  sacramento: [38.58, -121.49],
  'elk-grove': [38.41, -121.37],
  roseville: [38.75, -121.29],
  folsom: [38.68, -121.18],
  rocklin: [38.79, -121.24],
  auburn: [38.9, -121.08],
  'citrus-heights': [38.71, -121.28],
  carmichael: [38.62, -121.33],
  'fair-oaks': [38.65, -121.27],
  'el-dorado-hills': [38.69, -121.08],
  'rancho-cordova': [38.59, -121.3],
  'west-sacramento': [38.58, -121.53],
  davis: [38.54, -121.74],
  lincoln: [38.89, -121.29],
  antelope: [38.71, -121.33],
  'cameron-park': [38.67, -120.99],
  camino: [38.74, -120.67],
  elverta: [38.71, -121.46],
  galt: [38.25, -121.3],
  'gold-river': [38.63, -121.25],
  'granite-bay': [38.76, -121.17],
  loomis: [38.82, -121.19],
  'meadow-vista': [39.0, -121.02],
  'north-highlands': [38.69, -121.37],
  orangevale: [38.68, -121.22],
  penryn: [38.85, -121.17],
  placerville: [38.73, -120.8],
  'rio-linda': [38.69, -121.45],
  tracy: [37.74, -121.43],
  wilton: [38.41, -121.27],
  woodland: [38.68, -121.77],
};

/** Relative distance. A flat approximation is plenty across one metro area. */
const distance = (a: [number, number], b: [number, number]): number => {
  const latScale = Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot(a[0] - b[0], (a[1] - b[1]) * latScale);
};

/** Other cities, closest first, keeping only those `include` accepts. */
export const nearestCities = (
  slug: string,
  max: number,
  include: (city: City) => boolean = () => true,
): City[] => {
  const origin = CITY_CENTRES[slug];
  if (!origin) return [];
  return CITIES
    .filter(c => c.slug !== slug && CITY_CENTRES[c.slug] && include(c))
    .sort((a, b) => distance(origin, CITY_CENTRES[a.slug]) - distance(origin, CITY_CENTRES[b.slug]))
    .slice(0, max);
};
