import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import { locations } from '../../data/locations';
import type { Facility } from '../../types/facility';
import { careTypeLabel } from '../../lib/careTypes';
import { licenseBadge, licenseBadgeClasses } from '../../lib/licenseBadge';

// Chosen by hand. Homes on probation are left out (owner's decision, December
// 2026), also if one of these goes on probation in a later roster refresh.
const FEATURED_IDS = [
  'abounding-peace-elder-care',
  'abounding-peace-ii',
  'abounding-peace-iii',
  'golden-heritage',
  'golden-heritage-senior-care-ii-sacramento',
  'vita-bella-elderly-care-ii',
];
const FEATURED: Facility[] = FEATURED_IDS.flatMap(
  (id) => locations.find((f) => f.id === id && f.license_status !== 'on_probation') ?? [],
);

const formatPrice = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

const PhotoOrPlaceholder = ({ facility }: { facility: Facility }) => {
  const hero = facility.photos?.[0];
  if (hero) {
    return (
      <img
        src={hero.url}
        alt={hero.alt}
        loading="lazy"
        className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-700"
      />
    );
  }
  // Tasteful gradient placeholder using brand tokens only.
  return (
    <div
      aria-hidden="true"
      className="w-full h-56 bg-gradient-to-br from-sage-100 via-teal-50 to-teal-100"
    />
  );
};

const LicenseBadgePill = ({ facility }: { facility: Facility }) => {
  const badge = licenseBadge(facility);
  if (!badge) return null;
  const style = licenseBadgeClasses(badge.tone);
  return (
    <div className={`absolute top-3 left-3 inline-flex items-center gap-1.5 ${style.pill} text-xs font-medium rounded-full px-3 py-1.5 shadow-sm`}>
      <ShieldCheck size={14} className={style.icon} aria-hidden="true" />
      {badge.text}
    </div>
  );
};

const Card = ({ facility }: { facility: Facility }) => (
  <Link
    to={`/${facility.id}`}
    className="group bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 flex flex-col"
    aria-label={`${facility.name} in ${facility.city}, California`}
  >
    <div className="relative overflow-hidden">
      <PhotoOrPlaceholder facility={facility} />
      {/* Badge shape and tone both come from the shared module. This card used
          to hardcode the calm teal styling, so a facility on probation — one
          of them a featured partner — rendered as reassurance. And it fell
          through to a literal "License-verified" for records with no licence
          data at all. See src/lib/licenseBadge.ts. */}
      <LicenseBadgePill facility={facility} />
    </div>

    <div className="p-6 flex flex-col flex-1 gap-3">
      <h3 className="font-serif text-xl font-semibold text-neutral-800 group-hover:text-teal-700 transition-colors">
        {facility.name}
      </h3>

      <div className="flex items-center gap-2 text-neutral-600">
        <MapPin size={14} className="text-teal-700 flex-shrink-0" aria-hidden="true" />
        <span className="text-sm">
          {facility.neighborhood ? `${facility.neighborhood}, ` : ''}
          {facility.city}, CA
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {facility.care_types.map(t => (
          <span
            key={t}
            className="bg-teal-50 text-teal-800 rounded-full px-2.5 py-0.5 text-xs font-medium"
          >
            {careTypeLabel(t)}
          </span>
        ))}
      </div>

      {Number.isFinite(facility.price_range_low) && (
        <p className="text-neutral-700 text-sm mt-auto pt-2">
          From <span className="font-semibold text-neutral-800">
            {formatPrice(facility.price_range_low!)}
          </span>
          {Number.isFinite(facility.price_range_high) && (
            <>
              {' '}–{' '}
              <span className="font-semibold text-neutral-800">
                {formatPrice(facility.price_range_high!)}
              </span>
            </>
          )}
          <span className="text-neutral-600"> / month</span>
        </p>
      )}
    </div>
  </Link>
);

const FeaturedCommunities = () => (
  <section aria-labelledby="featured-heading" className="bg-neutral-50">
    <div className="container-custom py-16 md:py-20">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-teal-700 uppercase">
            Featured communities
          </p>
          <h2
            id="featured-heading"
            className="mt-2 font-serif text-3xl md:text-4xl font-bold text-neutral-800"
          >
            Sacramento communities to consider
          </h2>
        </div>
        <Link
          to="/locations"
          className="inline-flex items-center gap-2 text-teal-700 font-medium hover:text-teal-800 transition-colors self-start md:self-end"
        >
          See all {locations.length} communities
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURED.map(f => (
          <Card key={f.id} facility={f} />
        ))}
      </div>
    </div>
  </section>
);

export { FEATURED as FEATURED_COMMUNITIES };
export default FeaturedCommunities;
