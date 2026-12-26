import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { SITE_URL } from '../lib/constants';
import { locations } from '../data/locations';
import { boardAndCareCitiesByCounty } from '../lib/cityInventory';
import { GUIDE_LINKS } from '../lib/guideLinks';
import { STATE_LICENSE_SEARCH_URL } from '../lib/stateLicense';
import { buildBreadcrumbSchema, buildPageListSchema } from '../lib/schema';

/**
 * /board-and-care-homes: the region-wide entry point to the board & care city
 * pages. It targets the region and "by city", and leaves "board and care homes
 * in Sacramento" to /board-and-care-homes/sacramento so the two don't compete.
 */
const PATH = '/board-and-care-homes';
const homes = locations.filter(f => f.care_types.includes('board_and_care'));
const pricedCount = homes.filter(f => Number.isFinite(f.price_range_low)).length;
const counties = boardAndCareCitiesByCounty();
const cities = counties.flatMap(c => c.cities);

const TITLE = `Board and Care Homes by City: Compare ${homes.length} in Greater Sacramento`;
const DESCRIPTION = `Find small, state-licensed board and care homes near your family. Browse ${homes.length} homes in ${cities.length} Sacramento-area cities, with license status and capacity.`;

const QUESTIONS = [
  {
    title: 'Who is here at night?',
    body: 'Ask how many caregivers are on duty after bedtime, and whether they are awake or asleep on site.',
  },
  {
    title: 'What does the monthly price include?',
    body: 'Ask for one written quote with care fees added for the help your parent needs now, and what would raise it later.',
  },
  {
    title: 'What would make you ask someone to move?',
    body: 'Homes differ on how much care they can give. Ask about falls, wandering, two-person transfers and hospice.',
  },
  {
    title: 'May we see your last inspection report?',
    body: 'Then compare it with the public record on the state licensing site before you sign.',
  },
];

const linkClass = 'text-teal-700 hover:text-teal-800 font-medium underline underline-offset-2';

const BoardAndCareHomes = () => (
  <div className="flex flex-col min-h-screen">
    <SEO title={TITLE} description={DESCRIPTION} canonical={`${SITE_URL}${PATH}`} appendBrand={false} />
    <JsonLd
      data={buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Board & Care Homes', url: PATH },
      ])}
    />
    <JsonLd
      data={buildPageListSchema(
        cities.map(c => ({ name: `Board & Care Homes in ${c.name}, CA`, url: `${PATH}/${c.slug}` })),
        PATH,
      )}
    />

    <Header />
    <main className="flex-grow">
      <section className="bg-sage-50">
        <div className="container-custom py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-neutral-600 mb-6">
            <ol className="flex items-center flex-wrap gap-1">
              <li><Link to="/" className="hover:text-teal-700">Home</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} className="text-neutral-400" /></li>
              <li className="text-neutral-800 font-medium" aria-current="page">Board &amp; Care Homes</li>
            </ol>
          </nav>
          <div className="max-w-3xl">
            <h1 className="font-serif text-3xl md:text-5xl font-bold text-neutral-800 leading-tight">
              Board and care homes across the Sacramento area
            </h1>
            <p className="mt-5 text-lg text-neutral-700 leading-relaxed">
              A board and care home is a regular house where a few older adults live and get daily
              help with things like bathing, dressing, meals and medications. We list{' '}
              <strong>{homes.length}</strong> homes with six or fewer residents in{' '}
              <strong>{cities.length}</strong> cities, each matched to a state license record.
            </p>
            <p className="mt-4 text-lg text-neutral-700 leading-relaxed">
              A good place to start is the city closest to the person who will visit most.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="cities-heading" className="bg-white">
        <div className="container-custom py-12 md:py-16">
          <h2 id="cities-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
            Find board and care homes by city
          </h2>
          <div className="mt-8 space-y-10">
            {counties.map(({ county, cities: countyCities }) => (
              <div key={county}>
                <h3 className="font-serif text-xl font-semibold text-teal-800">{county} County</h3>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {countyCities.map(c => (
                    <li key={c.slug}>
                      <Link
                        to={`${PATH}/${c.slug}`}
                        className="group flex items-center justify-between bg-white border border-neutral-200 rounded-lg px-4 py-3 hover:border-teal-300 hover:shadow-sm transition-all"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin size={14} className="text-teal-700 flex-shrink-0" aria-hidden="true" />
                          <span className="font-medium text-neutral-800 group-hover:text-teal-700">{c.name}</span>
                        </span>
                        <span className="text-sm text-neutral-600">
                          {c.count} {c.count === 1 ? 'home' : 'homes'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="license-heading" className="bg-neutral-50">
        <div className="container-custom py-12 md:py-16">
          <div className="max-w-3xl text-lg text-neutral-700 leading-relaxed space-y-4">
            <h2 id="license-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
              Licensing and cost
            </h2>
            <p>
              In California these homes hold the same license as large assisted living communities: a
              Residential Care Facility for the Elderly, or RCFE. The Department of Social Services
              licenses and inspects them. Each home&apos;s page here shows its license number and the
              status we last matched. Check it again on the{' '}
              <a
                href={STATE_LICENSE_SEARCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                state&apos;s facility search
              </a>{' '}
              before you decide.
            </p>
            <p>
              Most small homes give prices by phone. Only {pricedCount} of the {homes.length} homes
              listed here publish one, so we don&apos;t show an average.{' '}
              <Link to="/contact" className={linkClass}>Ask an advisor</Link> what a home is charging
              now, or read{' '}
              <Link to="/resources/medi-cal-and-assisted-living" className={linkClass}>
                what Medi-Cal may cover
              </Link>.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="questions-heading" className="bg-white">
        <div className="container-custom py-12 md:py-16">
          <h2 id="questions-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
            Four questions to ask on a tour
          </h2>
          <ul className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {QUESTIONS.map(q => (
              <li key={q.title} className="bg-sage-50 border border-teal-100 rounded-xl p-5">
                <h3 className="font-serif text-lg font-semibold text-neutral-800">{q.title}</h3>
                <p className="mt-2 text-neutral-700 leading-relaxed">{q.body}</p>
              </li>
            ))}
          </ul>
          <h2 className="mt-12 font-serif text-2xl font-bold text-neutral-800">Read before you choose</h2>
          <ul className="mt-4 space-y-2">
            {GUIDE_LINKS.map(g => (
              <li key={g.to}><Link to={g.to} className={linkClass}>{g.title}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="advisor-heading" className="bg-coral-700 text-white">
        <div className="container-custom py-12 md:py-16">
          <h2 id="advisor-heading" className="font-serif text-2xl md:text-3xl font-bold">
            Want help narrowing the list?
          </h2>
          <p className="mt-3 text-white/90 leading-relaxed max-w-2xl">
            A local advisor can call homes about openings and prices and set up tours. There is no fee
            to families. We are paid by the home when there is a match.
          </p>
          <Link
            to="/contact"
            className="mt-6 bg-white text-coral-700 font-semibold rounded-lg px-6 py-4 inline-flex items-center gap-2 hover:bg-white/95 transition-colors"
          >
            Talk to an advisor
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default BoardAndCareHomes;
