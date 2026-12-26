
import { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LocationCard from '../components/LocationCard';
import SearchBar from '../components/SearchBar';
import SEO from '../components/SEO';
import { locations, searchLocations } from '../data/locations';
import type { CareType, Facility } from '../types/facility';
import { generatePageSEO } from '../utils/seoUtils';
import { SITE_URL } from '../lib/constants';
import { hasNonTrackingParams, legacyLocationsRedirect } from '../lib/locationsParams';
import { Filter, MapPin, SlidersHorizontal, X } from 'lucide-react';
import JsonLd from '../components/JsonLd';
import { buildBreadcrumbSchema, buildItemListSchema } from '../lib/schema';

/**
 * Care types a family can filter by. Only tags that real listings carry are
 * offered: every listing is a licensed RCFE, so independent living and skilled
 * nursing would always return the full list or nothing.
 */
const CARE_FILTERS: { value: CareType; label: string }[] = [
  { value: 'assisted_living', label: 'Assisted Living' },
  { value: 'memory_care', label: 'Memory Care' },
  { value: 'board_and_care', label: 'Board & Care Home (6 beds or fewer)' },
];
const CARE_VALUES = new Set<string>(CARE_FILTERS.map(c => c.value));

type SortKey = 'recommended' | 'price-low' | 'price-high' | 'name';
const SORT_KEYS: SortKey[] = ['recommended', 'price-low', 'price-high', 'name'];

const parseCareTypes = (raw: string | null): CareType[] =>
  (raw ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(s => CARE_VALUES.has(s)) as CareType[];

const Locations = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showFilters, setShowFilters] = useState(false);

  // The URL is the single source of truth for search, care type and sort, so
  // the homepage search box, shared links and the back button all agree.
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const searchQuery = params.get('search') ?? '';
  const careTypes = useMemo(() => parseCareTypes(params.get('care_type')), [params]);
  const sortParam = params.get('sort') as SortKey | null;
  const sort: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : 'recommended';

  // Draft selection inside the filter panel; applied on "Apply filters".
  const [draftCareTypes, setDraftCareTypes] = useState<CareType[]>(careTypes);
  useEffect(() => setDraftCareTypes(careTypes), [careTypes]);

  const filteredLocations = useMemo(() => {
    let list: Facility[] = searchQuery ? searchLocations(searchQuery) : locations;
    if (careTypes.length) {
      list = list.filter(f => careTypes.every(t => f.care_types.includes(t)));
    }
    if (sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'price-low' || sort === 'price-high') {
      // Only some listings publish a price. Priced listings come first, in the
      // chosen order; the rest keep their usual order after them.
      const dir = sort === 'price-low' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const pa = a.price_range_low, pb = b.price_range_low;
        const ha = Number.isFinite(pa), hb = Number.isFinite(pb);
        if (ha && hb) return (pa! - pb!) * dir;
        if (ha !== hb) return ha ? -1 : 1;
        return 0;
      });
    }
    return list;
  }, [searchQuery, careTypes, sort]);

  const updateParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v); else next.delete(k);
    }
    const qs = next.toString();
    navigate(qs ? `/locations?${qs}` : '/locations');
  };

  const handleSearch = (query: string) => updateParams({ search: query });

  const clearSearch = () => navigate('/locations');

  const applyFilters = () => {
    updateParams({ care_type: draftCareTypes.length ? draftCareTypes.join(',') : null });
    setShowFilters(false);
  };

  const clearFilters = () => {
    setDraftCareTypes([]);
    updateParams({ care_type: null });
  };

  const toggleDraftCare = (t: CareType) =>
    setDraftCareTypes(prev => (prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]));

  const activeCareLabels = CARE_FILTERS.filter(c => careTypes.includes(c.value)).map(c => c.label);

  const seoData = generatePageSEO('locations');
  const dynamicDescription = searchQuery
    ? `${filteredLocations.length} senior living communities found for "${searchQuery}" in Sacramento, CA. Compare pricing, amenities, and care services.`
    : seoData.description;

  /**
   * On-site search results are noindexed.
   *
   * `/locations?search=elk%20grove` had been indexed and was ranking for
   * city-level Elk Grove queries, competing with /assisted-living/elk-grove and
   * splitting the signal a third way. Parameterised search URLs also multiply
   * without bound — one was indexed, and nothing stopped the rest following.
   *
   * Deliberately NOT redirected or removed: on-site search is a feature
   * families use. It simply does not belong in Google's index.
   *
   * We key off the raw query string rather than `searchQuery` state because
   * state is populated by an effect — on the first render after navigation it
   * is still empty, and a crawler that snapshots early would otherwise see an
   * indexable page. The URL is correct immediately.
   *
   * Links that only carry tracking tags (utm_*, gclid, fbclid...) show the plain
   * directory, so they stay indexable and canonicalise to clean /locations.
   *
   * The canonical is self-referencing while a query string is present. Pointing
   * it at the clean /locations would contradict the noindex and risk Google
   * applying the noindex to /locations itself.
   */
  const hasQueryString = hasNonTrackingParams(location.search);
  const canonical = hasQueryString
    ? `${SITE_URL}/locations${location.search}`
    : `${SITE_URL}/locations`;

  const legacyTarget = legacyLocationsRedirect(location.search);
  if (legacyTarget) return <Navigate to={legacyTarget} replace />;

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title={searchQuery ? `${searchQuery} Senior Living Communities in Sacramento` : seoData.title}
        description={dynamicDescription}
        keywords={seoData.keywords}
        canonical={canonical}
        noindex={hasQueryString}
      />
      {/* ItemList reflects the full directory, not the filtered view, so
          search-result variants don't ship a different schema to crawlers. */}
      <JsonLd data={buildItemListSchema(locations, '/locations')} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Communities', url: '/locations' },
        ])}
      />

      <Header />
      
      <main className="flex-grow bg-neutral-50">
        <div className="bg-senior-blue text-white py-8">
          <div className="container-custom">
            <h1 className="text-3xl font-bold mb-4">
              Sacramento Assisted Living Directory
            </h1>
            <p className="text-xl text-white/90 mb-6">
              Explore our comprehensive directory of {locations.length} senior living communities across Sacramento. 
              Find assisted living, memory care, and small board & care homes that meet your needs.
            </p>
            
            <div className="relative mb-6">
              <SearchBar 
                onSearch={handleSearch} 
                placeholder="Search by community name, location, or care type..." 
              />
              {searchQuery && (
                <div className="mt-4 flex items-center text-white/90">
                  <span>
                    Showing {filteredLocations.length} results for "{searchQuery}"
                  </span>
                  <button 
                    onClick={clearSearch}
                    className="ml-3 flex items-center text-white hover:text-senior-sand"
                  >
                    <X size={16} className="mr-1" /> Clear
                  </button>
                </div>
              )}
            </div>

            {/* SEO Content for Directory Page */}
            <div className="bg-white/10 rounded-lg p-6 mb-4">
              <p className="text-white/90 text-sm leading-relaxed">
                Our directory features senior living communities throughout the Sacramento area, from downtown locations 
                to suburban neighborhoods like Carmichael, Elk Grove, and Natomas. Compare amenities, care services, 
                and pricing to find the right fit for your loved one's needs and preferences.
              </p>
            </div>
          </div>
        </div>
        
        <div className="container-custom py-8">
          <div className="flex flex-wrap items-center justify-between mb-6">
            <div className="mb-4 md:mb-0">
              <h2 className="text-xl font-bold text-senior-slate">
                {filteredLocations.length} Communities Available
              </h2>
              <p className="text-neutral-600 text-sm mt-1">
                {activeCareLabels.length
                  ? <>Showing: {activeCareLabels.join(' + ')} · <button type="button" onClick={clearFilters} className="underline hover:text-senior-blue">Clear filters</button></>
                  : 'Compare costs, amenities, and care options across Sacramento'}
              </p>
            </div>
            
            <div className="flex space-x-4">
              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center px-4 py-2 border border-neutral-300 rounded-md bg-white hover:bg-neutral-50 transition-colors"
              >
                <SlidersHorizontal size={18} className="mr-2" />
                Filters
              </button>
              
              <div className="relative">
                <label htmlFor="locations-sort" className="sr-only">Sort communities</label>
                <select
                  id="locations-sort"
                  className="appearance-none px-4 py-2 pr-8 border border-neutral-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-senior-blue"
                  value={sort}
                  onChange={(e) => updateParams({ sort: e.target.value === 'recommended' ? null : e.target.value })}
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                  <Filter size={16} className="text-neutral-500" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Filters Panel */}
          {showFilters && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-6 animate-fade-in">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-senior-slate">Filter Communities</h3>
                <button 
                  onClick={() => setShowFilters(false)}
                  className="text-neutral-500 hover:text-neutral-700"
                >
                  <X size={20} />
                </button>
              </div>
              
              <fieldset>
                <legend className="font-medium mb-2">Care type</legend>
                <div className="space-y-2">
                  {CARE_FILTERS.map(c => (
                    <label key={c.value} className="flex items-center">
                      <input
                        type="checkbox"
                        className="rounded text-senior-blue mr-2"
                        checked={draftCareTypes.includes(c.value)}
                        onChange={() => toggleDraftCare(c.value)}
                      />
                      {c.label}
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-sm text-neutral-600">
                  To narrow by city or ZIP code, use the search box above.
                </p>
              </fieldset>

              <div className="mt-6 flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 border border-neutral-300 rounded text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={applyFilters}
                  className="px-4 py-2 bg-senior-blue text-white rounded hover:bg-senior-blue/90 transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )}
          
          {filteredLocations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLocations.map((location) => (
                <LocationCard key={location.id} location={location} />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-neutral-100 rounded-full mb-4">
                <MapPin size={32} className="text-neutral-400" />
              </div>
              <h3 className="text-xl font-bold text-senior-slate mb-2">No Communities Found</h3>
              <p className="text-neutral-600 max-w-md mx-auto">
                {activeCareLabels.length
                  ? <>None of the listings that match your search are marked {activeCareLabels.join(' + ')} in our data yet. A free local advisor can check which homes nearby can meet your loved one's needs.</>
                  : <>We couldn't find any communities matching your search. Try a different city, ZIP code or community name.</>}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {activeCareLabels.length > 0 && (
                  <button type="button" onClick={clearFilters} className="btn-primary">
                    Show all care types
                  </button>
                )}
                <Link to="/contact" className="btn-secondary">
                  Talk to an advisor
                </Link>
                <button type="button" onClick={clearSearch} className="underline text-senior-blue self-center">
                  View all communities
                </button>
              </div>
            </div>
          )}

          {/* Additional SEO Content at Bottom */}
          <div className="mt-12 bg-white rounded-lg shadow-md p-8">
            <h2 className="text-2xl font-bold text-senior-slate mb-4">
              Your Guide to Sacramento Senior Living
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-bold text-senior-slate mb-3">Popular Sacramento Areas</h3>
                <ul className="space-y-2 text-neutral-600">
                  <li>• <strong>Carmichael</strong> - Established community with excellent medical access</li>
                  <li>• <strong>Elk Grove</strong> - Modern communities with resort-style amenities</li>
                  <li>• <strong>Natomas</strong> - Newer developments with active lifestyle options</li>
                  <li>• <strong>Midtown</strong> - Urban convenience with cultural attractions nearby</li>
                </ul>
              </div>
              <div>
                <h3 className="text-lg font-bold text-senior-slate mb-3">Types of Care Available</h3>
                <ul className="space-y-2 text-neutral-600">
                  <li>• <strong>Memory Care</strong> - Specialized support for Alzheimer's and dementia</li>
                  <li>• <strong>Assisted Living</strong> - Help with daily activities while maintaining independence</li>
                  <li>• <strong>Board &amp; Care Homes</strong> - Small licensed homes, usually six residents or fewer</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Locations;
