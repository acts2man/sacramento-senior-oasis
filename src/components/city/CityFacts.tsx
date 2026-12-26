import { Link } from 'react-router-dom';
import type { Facility } from '../../types/facility';
import type { City } from '../../data/cities';
import { CITY_GUIDES } from '../../data/cityGuides';
import { CITY_INSPECTION_FACTS, STATE_FILE_DATE } from '../../data/cityFacts.generated';
import { COUNTY_SERVICES_URL, localHelpFor } from '../../data/localHelp';

/** Below this, totals describe one or two homes rather than a city. */
const MIN_HOMES = 5;
const MAX_LARGEST = 10;
const MAX_ZIPS = 10;

const linkClasses =
  'text-teal-700 hover:text-teal-800 font-medium underline underline-offset-2';

const fileDate = new Date(`${STATE_FILE_DATE}T12:00:00Z`).toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

type Sized = Facility & { capacity: number };

const SIZE_BANDS = [
  { label: '6 or fewer residents', test: (n: number) => n <= 6 },
  { label: '7 to 49 residents', test: (n: number) => n > 6 && n < 50 },
  { label: '50 or more residents', test: (n: number) => n >= 50 },
];

const beds = (list: Sized[]) => list.reduce((sum, f) => sum + f.capacity, 0);

const th = 'text-left font-semibold text-neutral-800 px-4 py-3';
const td = 'px-4 py-3 text-neutral-700';
const num = 'text-right tabular-nums';

const Table = ({ caption, head, rows }: {
  caption: string;
  head: string[];
  rows: { key: string; cells: React.ReactNode[] }[];
}) => (
  <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
    <table className="w-full text-sm md:text-base">
      <caption className="text-left font-semibold text-neutral-800 px-4 py-3 border-b border-neutral-200">
        {caption}
      </caption>
      <thead className="bg-teal-50">
        <tr>
          {head.map((h, i) => (
            <th key={h} scope="col" className={`${th} ${i > 0 ? 'text-right' : ''}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className="border-t border-neutral-100">
            {r.cells.map((c, i) =>
              i === 0 ? (
                <th key={i} scope="row" className={`${td} text-left font-normal`}>{c}</th>
              ) : (
                <td key={i} className={`${td} ${num}`}>{c}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/** Homes and beds by size and ZIP, the largest communities, and local notes. */
export const CityInventory = ({ city, facilities }: { city: City; facilities: Facility[] }) => {
  const sized = facilities.filter((f): f is Sized => Number.isFinite(f.capacity));
  if (sized.length < MIN_HOMES) return null;
  const guide = CITY_GUIDES[city.slug];

  const bands = SIZE_BANDS.map((b) => ({ ...b, homes: sized.filter((f) => b.test(f.capacity)) }))
    .filter((b) => b.homes.length > 0);

  const largest = sized
    .filter((f) => f.capacity >= 50)
    .sort((a, b) => b.capacity - a.capacity || a.name.localeCompare(b.name))
    .slice(0, MAX_LARGEST);

  const byZip = new Map<string, Sized[]>();
  for (const f of sized) byZip.set(f.zip, [...(byZip.get(f.zip) ?? []), f]);
  const zips = [...byZip].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  return (
    <section aria-labelledby="inventory-heading" className="bg-white">
      <div className="container-custom pb-12 md:pb-16">
        <h2 id="inventory-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
          Choosing a care home in {city.name}
        </h2>
        {guide && (
          <div className="mt-4 space-y-4 max-w-3xl text-lg text-neutral-700 leading-relaxed">
            {guide.notes.map((n) => <p key={n}>{n}</p>)}
          </div>
        )}
        <div className="mt-8 grid lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
            <Table
              caption={`${city.name} homes by size`}
              head={['Licensed for', 'Homes', 'Beds']}
              rows={[
                ...bands.map((b) => ({
                  key: b.label,
                  cells: [b.label, b.homes.length, beds(b.homes).toLocaleString('en-US')],
                })),
                {
                  key: 'total',
                  cells: [
                    <strong key="t">Total</strong>,
                    <strong key="h">{sized.length}</strong>,
                    <strong key="b">{beds(sized).toLocaleString('en-US')}</strong>,
                  ],
                },
              ]}
            />
            {zips.length > 1 && (
              <Table
                caption={zips.length > MAX_ZIPS ? `ZIP codes with the most homes` : `Homes by ZIP code`}
                head={['ZIP code', 'Homes', 'Beds']}
                rows={zips.slice(0, MAX_ZIPS).map(([zip, homes]) => ({
                  key: zip,
                  cells: [
                    guide?.zipAreas?.[zip] ? `${zip} (${guide.zipAreas[zip]})` : zip,
                    homes.length,
                    beds(homes).toLocaleString('en-US'),
                  ],
                }))}
              />
            )}
          </div>
          {largest.length > 0 && (
            <Table
              caption={`Largest communities in ${city.name}`}
              head={['Community', 'ZIP', 'Beds']}
              rows={largest.map((f) => ({
                key: f.id,
                cells: [<Link key={f.id} to={`/${f.id}`} className={linkClasses}>{f.name}</Link>, f.zip, f.capacity],
              }))}
            />
          )}
        </div>
        <p className="mt-4 text-sm text-neutral-600 max-w-3xl">
          Beds are the most residents each license allows, not open rooms.
          {facilities.length > sized.length &&
            ` ${facilities.length - sized.length} of our listings have no license matched on the state list, so they are not counted here.`}
          {' '}Source: California Community Care Licensing, {fileDate}.
        </p>
      </div>
    </section>
  );
};

/** What the state's own visit records say about the city as a whole. */
export const CityInspections = ({ city }: { city: City }) => {
  const facts = CITY_INSPECTION_FACTS[city.slug];
  if (!facts || facts.homes < MIN_HOMES) return null;
  const tiles = [
    { value: facts.visitedPastYear, label: 'had a state visit in the past year' },
    { value: facts.noTypeA, label: 'have no Type A citation on file' },
    { value: facts.substantiated, label: 'have had a complaint the state confirmed' },
  ];
  return (
    <section aria-labelledby="inspections-heading" className="bg-sage-50">
      <div className="container-custom py-12 md:py-16">
        <h2 id="inspections-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
          What state inspections show in {city.name}
        </h2>
        <p className="mt-4 text-lg text-neutral-700 leading-relaxed max-w-3xl">
          The state inspects every licensed home and publishes what it finds. Of the{' '}
          {facts.homes} licensed {city.name} homes we list:
        </p>
        <dl className="mt-6 grid sm:grid-cols-3 gap-3">
          {tiles.map((t) => (
            <div key={t.label} className="flex flex-col-reverse justify-end bg-white border border-teal-100 rounded-xl px-4 py-3">
              <dt className="mt-1 text-sm text-neutral-600 leading-snug">{t.label}</dt>
              <dd className="font-serif text-2xl font-bold text-teal-800">{t.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-neutral-700 leading-relaxed max-w-3xl">
          A Type A citation is the more serious kind. It means the inspector found an immediate risk to
          residents' health, safety, or rights. One citation does not make a home a bad choice, and a clean
          record can simply mean the home is new. Read what happened, when, and whether it was fixed. Each
          profile here links to the home's own state record, and our guide shows{' '}
          <Link to="/guides/check-assisted-living-license" className={linkClasses}>
            how to read it
          </Link>.
        </p>
        <p className="mt-4 text-sm text-neutral-600 max-w-3xl">
          Source: California Community Care Licensing records dated {fileDate}, covering about five years of visits.
        </p>
      </div>
    </section>
  );
};

/** Free public help. Renders only for counties whose services were checked. */
export const CityLocalHelp = ({ city }: { city: City }) => {
  const help = localHelpFor(city.county);
  if (help.length === 0) return null;
  return (
    <section aria-labelledby="local-help-heading" className="bg-sage-50">
      <div className="container-custom py-12 md:py-16">
        <h2 id="local-help-heading" className="font-serif text-2xl md:text-3xl font-bold text-neutral-800">
          Free public help for {city.name} families
        </h2>
        <p className="mt-3 text-neutral-700 max-w-2xl">
          These agencies serve {city.county} County. They are not connected to this directory.
        </p>
        <ul className="mt-6 grid md:grid-cols-2 gap-4">
          {help.map((h) => (
            <li key={h.name} className="bg-white border border-neutral-200 rounded-xl p-5">
              <h3 className="font-serif text-lg font-semibold text-neutral-800">
                {h.url ? <a href={h.url} target="_blank" rel="noopener noreferrer" className="hover:text-teal-700 underline underline-offset-2">{h.name}</a> : h.name}
              </h3>
              <a href={`tel:+1${h.phone.replace(/\D/g, '')}`} className={`${linkClasses} inline-block py-1`}>
                {h.phone}
              </a>
              <p className="mt-1 text-neutral-700 leading-relaxed">{h.what}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-neutral-600">
          Numbers checked December 2026 on the state's{' '}
          <a href={COUNTY_SERVICES_URL} target="_blank" rel="noopener noreferrer" className={linkClasses}>
            county services page
          </a>.
        </p>
      </div>
    </section>
  );
};
