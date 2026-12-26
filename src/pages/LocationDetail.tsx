import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Map from '../components/Map';
import InquiryForm from '../components/InquiryForm';
import LocationCard from '../components/LocationCard';
import ExploreMore from '../components/community/ExploreMore';

import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import TypicalCareServices from '../components/community/TypicalCareServices';
import HomeInContext from '../components/community/HomeInContext';
import CostGuidance from '../components/community/CostGuidance';
import DisclaimerAndClaim from '../components/community/DisclaimerAndClaim';
import { getLocationById, getFeaturedLocations } from '../data/locations';
import { cityNameToSlug, findCityBySlug } from '../data/cities';
import type { Facility } from '../types/facility';
import { generateLocationSEO, CITY_ROLLUP_LINKS } from '../utils/seoUtils';
import { DIRECTORY_PHONE, SITE_URL, formatPhoneForDisplay, formatPhoneForTel } from '../lib/constants';
import { buildBreadcrumbSchema, buildLocalBusinessSchema } from '../lib/schema';
import { careTypeLabel } from '../lib/careTypes';
import { stateLicenseRecordUrl } from '../lib/stateLicense';
import {
  MapPin,
  Mail,
  Award,
  ArrowLeft,
  ChevronRight,
  Phone,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../components/ui/button';

const FORM_ANCHOR_ID = 'facility-lead-form';

const LocationDetail = () => {
  const { id } = useParams<{ id: string }>();
  // Derived during render, never in an effect. As state set by an effect, every
  // valid profile first rendered "Location not found" with a noindex tag, and
  // moving from a valid profile to an unknown id kept showing the old profile.
  const location = useMemo(() => (id ? getLocationById(id) : undefined), [id]);
  const featuredLocations = useMemo(
    () => getFeaturedLocations().filter(l => l.id !== id).slice(0, 3),
    [id],
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    setActiveImageIndex(0);
    window.scrollTo(0, 0);
  }, [id]);

  if (!location) {
    return (
      <div className="flex flex-col min-h-screen">
        <SEO
          title="Location not found"
          description="The requested senior living community could not be found. Browse our directory of Sacramento area senior living communities."
          noindex
        />
        <Header />
        <main className="flex-grow bg-neutral-50 py-12">
          <div className="container-custom text-center">
            <h1 className="text-2xl font-bold mb-4">Location not found</h1>
            <Link to="/locations" className="text-senior-blue hover:underline">
              View all communities
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const seoData = generateLocationSEO(location);
  // Present only for communities explicitly opted in to city-level
  // de-optimisation. Undefined for every other community page.
  const rollup = CITY_ROLLUP_LINKS[location.id];

  const city = findCityBySlug(cityNameToSlug(location.city));

  const photos = location.photos || [];
  const heroPhoto = photos[activeImageIndex];
  const careLabels = location.care_types.map(careTypeLabel);

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title={seoData.title}
        description={seoData.description}
        keywords={seoData.keywords}
        ogImage={heroPhoto?.url}
        ogType="place"
        canonical={`${SITE_URL}/${location.id}`}
        appendBrand={seoData.appendBrand}
      />
      <JsonLd data={buildLocalBusinessSchema(location)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Assisted Living', url: '/assisted-living' },
          ...(city ? [{ name: city.name, url: `/assisted-living/${city.slug}` }] : []),
          { name: location.name, url: `/${location.id}` },
        ])}
      />

      <Header />

      <main className="flex-grow bg-neutral-50">
        {/* Breadcrumb */}
        <div className="bg-white border-b">
          <div className="container-custom py-3">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-y-1 text-sm text-neutral-600">
              <Link to="/" className="hover:text-senior-blue">Home</Link>
              <ChevronRight size={12} className="mx-2" />
              <Link to="/assisted-living" className="hover:text-senior-blue">Assisted Living</Link>
              <ChevronRight size={12} className="mx-2" aria-hidden="true" />
              {city && (
                <>
                  <Link to={`/assisted-living/${city.slug}`} className="hover:text-senior-blue">{city.name}</Link>
                  <ChevronRight size={12} className="mx-2" aria-hidden="true" />
                </>
              )}
              <span className="text-neutral-700 font-medium" aria-current="page">{location.name}</span>
            </nav>
          </div>
        </div>

        {/* Location Header */}
        <div className="bg-white shadow-sm">
          <div className="container-custom py-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-senior-slate">{location.name}</h1>
                <div className="flex items-center mt-2 text-neutral-600">
                  <MapPin size={18} className="mr-1" />
                  <span>{location.street_address}, {location.city}, CA {location.zip}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {careLabels.map(label => (
                    <span key={label} className="bg-senior-light text-senior-blue px-3 py-1 rounded-full text-sm font-medium">
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 md:mt-0">
                <Button
                  className="btn-primary flex items-center"
                  asChild
                >
                  <a href={`#${FORM_ANCHOR_ID}`}>
                    <Mail size={16} />
                    <span>Request Info</span>
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* City roll-up link. Rendered directly beneath the header block and
            above the gallery so it is visible without scrolling — the whole
            point is that families searching city-wide, and crawlers reading
            this page, are handed the city page immediately. Only communities
            listed in CITY_ROLLUP_LINKS render this. */}
        {rollup && (
          <div className="bg-white border-b border-neutral-200">
            <div className="container-custom py-4">
              <Link
                to={rollup.to}
                className="group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 bg-senior-light border border-senior-blue/20 rounded-lg px-5 py-4 hover:border-senior-blue/50 transition-colors"
              >
                <span className="text-neutral-700">
                  Looking at options across the city?
                </span>
                <span className="inline-flex items-center font-semibold text-senior-blue group-hover:underline underline-offset-2">
                  {rollup.label}
                  <ChevronRight
                    size={16}
                    className="ml-1 group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* Photo Gallery */}
        {heroPhoto && (
          <div className="container-custom py-6">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="relative h-96">
                <img
                  src={heroPhoto.url}
                  alt={heroPhoto.alt}
                  className="w-full h-full object-cover"
                />

                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImageIndex(prev => (prev > 0 ? prev - 1 : photos.length - 1))}
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
                      aria-label="Previous image"
                    >
                      <ArrowLeft size={20} />
                    </button>
                    <button
                      onClick={() => setActiveImageIndex(prev => (prev < photos.length - 1 ? prev + 1 : 0))}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
                      aria-label="Next image"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="p-4 flex space-x-2 overflow-x-auto">
                  {photos.map((photo, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-md overflow-hidden ${activeImageIndex === index ? 'ring-2 ring-senior-blue' : 'opacity-70'}`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.alt}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="container-custom py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Location Info */}
            <div className="lg:col-span-2">
              {/* About — directory-curated description.
                  When owner_extended_description exists, we render the
                  owner's supplemental text below the directory description
                  with a verified-by-owner badge; if not present, the
                  directory description stands alone. */}
              <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                <h2 className="text-2xl font-bold text-senior-slate mb-4">About {location.name}</h2>
                <p className="text-neutral-700 leading-relaxed">{location.description}</p>
                <HomeInContext facility={location} />

                {location.owner_extended_description && (
                  <div className="mt-4 p-4 border border-teal-200 bg-teal-50 rounded-lg">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-teal-800 uppercase mb-2">
                      <ShieldCheck size={14} aria-hidden="true" />
                      Added by the community
                    </div>
                    <p className="text-neutral-700 leading-relaxed">
                      {location.owner_extended_description}
                    </p>
                  </div>
                )}

                <div className="mt-6 bg-senior-light p-4 rounded-lg">
                  <h3 className="font-bold text-senior-slate mb-2 flex items-center">
                    <Award size={18} className="mr-2 text-senior-blue" aria-hidden="true" />
                    Care Types
                  </h3>
                  <ul className="text-neutral-700 space-y-1">
                    {careLabels.map(label => (
                      <li key={label}>{label}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* License panel — CDSS / Community Care Licensing transparency */}
              {location.license_number && (
                <LicensePanel facility={location} />
              )}

              {/* Care services — category-level RCFE baseline OR owner-verified */}
              <TypicalCareServices facility={location} />

              {/* Cost guidance — regional reference / qualitative / owner-verified.
                  NEVER a fabricated per-home price. */}
              <CostGuidance facility={location} />

              {/* Map — only when we have real geo for this facility */}
              {Number.isFinite(location.lat) && Number.isFinite(location.lng) && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-2xl font-bold text-senior-slate mb-4">Location & Directions</h2>
                  <Map
                    lat={location.lat!}
                    lng={location.lng!}
                    name={location.name}
                    address={`${location.street_address}, ${location.city}, CA ${location.zip}`}
                  />
                </div>
              )}

              {/* Similar homes, the city pages and the guides */}
              <ExploreMore facility={location} />

              {/* Featured partners. These are the same few homes on every page,
                  so they are labelled as featured, not as similar. */}
              {featuredLocations.length > 0 && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-2xl font-bold text-senior-slate mb-4">Featured communities</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {featuredLocations.map((featured) => (
                      <LocationCard key={featured.id} location={featured} showDescription={false} />
                    ))}
                  </div>
                </div>
              )}

              {/* Honest-framing disclaimer + owner "claim this listing" CTA */}
              <DisclaimerAndClaim facility={location} />
            </div>

            {/* Right Column - Lead capture */}
            <div>
              <div className="sticky top-24" id={FORM_ANCHOR_ID}>
                {/* Primary CTA card */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-bold text-senior-slate mb-2">
                    Request information about {location.name}
                  </h2>
                  <p className="text-neutral-600 mb-4">
                    Our placement advisors can answer questions, share availability, and arrange a tour at no cost to your family.
                  </p>
                  {DIRECTORY_PHONE && (
                    <Button
                      className="w-full mb-2 flex items-center justify-center gap-2"
                      variant="outline"
                      asChild
                    >
                      <a href={formatPhoneForTel(DIRECTORY_PHONE)}>
                        <Phone size={16} />
                        <span>Call our advisor: {formatPhoneForDisplay(DIRECTORY_PHONE)}</span>
                      </a>
                    </Button>
                  )}
                </div>

                {/* Lead form */}
                <InquiryForm
                  communityName={location.name}
                  communityId={location.id}
                  compact
                />
              </div>
            </div>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
};

/**
 * License transparency panel. Shows the CDSS / Community Care Licensing
 * fields verbatim and links to the public CCLD facility search so families
 * can verify the record themselves. "On probation" is shown distinctly
 * rather than hidden — the moat is honesty, not flattering display.
 */
const LicensePanel = ({ facility }: { facility: Facility }) => {
  const isProbation = facility.license_status === 'on_probation';
  const isCurrent = facility.license_status === 'current';

  const recordUrl = stateLicenseRecordUrl(facility.license_number);

  const dateLabel = facility.license_effective_date
    ? new Date(facility.license_effective_date + 'T00:00:00').toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className={`rounded-lg shadow-md p-6 mb-6 border ${isProbation ? 'bg-amber-50 border-amber-300' : 'bg-white border-neutral-200'}`}>
      <div className="flex items-start gap-3 mb-4">
        {isProbation ? (
          <AlertTriangle size={22} className="text-amber-700 flex-shrink-0 mt-1" aria-hidden="true" />
        ) : (
          <ShieldCheck size={22} className="text-teal-700 flex-shrink-0 mt-1" aria-hidden="true" />
        )}
        <div>
          <h2 className="text-xl font-bold text-senior-slate">
            {isProbation ? 'License on probation' : 'License-verified'}
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            CA Department of Social Services — Community Care Licensing Division
          </p>
        </div>
      </div>

      {isProbation && (
        <p className="text-sm text-amber-900 mb-4 leading-relaxed">
          This facility's license is currently <strong>on probation</strong> with the
          California Department of Social Services. Verify the current status on the
          public CCLD facility search before touring.
        </p>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        {facility.license_number && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">License #</dt>
            <dd className="font-semibold text-senior-slate mt-0.5">{facility.license_number}</dd>
          </div>
        )}
        {facility.license_type && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">License type</dt>
            <dd className="font-semibold text-senior-slate mt-0.5">
              {facility.license_type === 'RCFE' ? 'RCFE (Residential Care for the Elderly)' : facility.license_type}
            </dd>
          </div>
        )}
        {facility.license_status && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">Status</dt>
            <dd className={`font-semibold mt-0.5 ${isProbation ? 'text-amber-800' : isCurrent ? 'text-teal-700' : 'text-senior-slate'}`}>
              {isProbation ? 'On probation' : isCurrent ? 'Current' : facility.license_status}
            </dd>
          </div>
        )}
        {dateLabel && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">Licensed since</dt>
            <dd className="font-semibold text-senior-slate mt-0.5">{dateLabel}</dd>
          </div>
        )}
        {Number.isFinite(facility.capacity) && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">Licensed capacity</dt>
            <dd className="font-semibold text-senior-slate mt-0.5">{facility.capacity} residents</dd>
          </div>
        )}
        {facility.county && (
          <div>
            <dt className="text-neutral-500 uppercase tracking-wide text-xs">County</dt>
            <dd className="font-semibold text-senior-slate mt-0.5">{facility.county}</dd>
          </div>
        )}
      </dl>

      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
        <a
          href={recordUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800"
        >
          See inspections and citations on the state&apos;s site
          <ExternalLink size={14} aria-hidden="true" />
        </a>
        <Link to="/guides/check-assisted-living-license" className="text-teal-700 hover:text-teal-800">
          How to read the record
        </Link>
      </p>
    </div>
  );
};

export default LocationDetail;
