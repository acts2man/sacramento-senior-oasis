import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cityNameToSlug, findCityBySlug } from '../../data/cities';
import { cityCareCounts } from '../../lib/cityInventory';
import { GUIDE_LINKS } from '../../lib/guideLinks';
import { similarHomes } from '../../lib/similarHomes';
import type { Facility } from '../../types/facility';

const linkClass = 'text-senior-blue font-medium hover:underline underline-offset-2';

/**
 * Where to go next from a community page: similar homes, the full list for the
 * city, and the family guides. Before this, a profile linked to no other page
 * about its own city.
 */
const ExploreMore = ({ facility }: { facility: Facility }) => {
  const homes = similarHomes(facility);
  const city = findCityBySlug(cityNameToSlug(facility.city));
  const counts = city ? cityCareCounts(city.slug) : { assistedLiving: 0, boardAndCare: 0 };
  const allInCity = homes.every(h => h.city === facility.city);

  return (
    <>
      {homes.length > 0 && (
        <section aria-labelledby="similar-homes-heading" className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 id="similar-homes-heading" className="text-2xl font-bold text-senior-slate mb-4">
            Similar homes {allInCity ? 'in' : 'near'} {facility.city}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {homes.map(h => (
              <li key={h.id}>
                <Link
                  to={`/${h.id}`}
                  className="group flex h-full items-center justify-between gap-3 border border-neutral-200 rounded-lg px-4 py-3 hover:border-senior-blue/50 transition-colors"
                >
                  <span>
                    <span className="block font-semibold text-senior-slate group-hover:text-senior-blue">
                      {h.name}
                    </span>
                    <span className="block text-sm text-neutral-600 mt-0.5">
                      {h.city}, CA {h.zip}
                      {Number.isFinite(h.capacity) && ` · ${h.capacity} beds`}
                    </span>
                  </span>
                  <ChevronRight size={16} className="text-neutral-400 flex-shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {city && (
            <p className="mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2">
              {counts.assistedLiving > 0 && (
                <Link to={`/assisted-living/${city.slug}`} className={linkClass}>
                  Assisted living in {city.name}
                </Link>
              )}
              {counts.boardAndCare > 0 && (
                <Link to={`/board-and-care-homes/${city.slug}`} className={linkClass}>
                  Board &amp; care homes in {city.name}
                </Link>
              )}
            </p>
          )}
        </section>
      )}

      <section aria-labelledby="family-guides-heading" className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 id="family-guides-heading" className="text-2xl font-bold text-senior-slate mb-4">
          Guides for families
        </h2>
        <ul className="space-y-2">
          {GUIDE_LINKS.map(g => (
            <li key={g.to}>
              <Link to={g.to} className={linkClass}>{g.title}</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
};

export default ExploreMore;
