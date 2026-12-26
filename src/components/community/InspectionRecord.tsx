import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { STATE_FILE_DATE } from '../../data/cityFacts.generated';
import { INSPECTIONS } from '../../data/inspections.generated';
import { locations } from '../../data/locations';
import { stateLicenseRecordUrl } from '../../lib/stateLicense';
import type { Facility } from '../../types/facility';

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const linkClass = 'text-teal-700 hover:text-teal-800 font-medium underline underline-offset-2';

/** One sentence placing the home among the others we list in its city. */
export const HomeInContext = ({ facility }: { facility: Facility }) => {
  if (!Number.isFinite(facility.capacity)) return null;
  const small = facility.capacity! <= 6;
  const peers = locations.filter(
    (f) => f.city === facility.city && Number.isFinite(f.capacity) && f.capacity! <= 6 === small,
  );
  if (peers.length < 2) return null;
  const inZip = peers.filter((f) => f.zip === facility.zip).length;
  const kind = small ? 'homes licensed for six or fewer residents' : 'communities licensed for more than six residents';
  const rank = peers.filter((f) => f.capacity! > facility.capacity!).length + 1;
  const tied = peers.filter((f) => f.capacity === facility.capacity).length > 1;
  return (
    <p className="mt-4 text-neutral-700 leading-relaxed">
      It is one of {peers.length} {kind} that we list in {facility.city}
      {inZip > 1 && inZip < peers.length && `, and one of ${inZip} in ZIP code ${facility.zip}`}.
      {!small && !tied && rank === 1 && ' It has the most licensed beds of any we list there.'}
    </p>
  );
};

/**
 * The home's own numbers from the state's licensing export. Counts only, with
 * no score or judgement, and always a link to the full record.
 */
const InspectionRecord = ({ facility }: { facility: Facility }) => {
  const row = facility.license_number && INSPECTIONS[facility.license_number.padStart(9, '0')];
  if (!row) return null;
  const [lastVisit, visits, complaintVisits, citations, typeA, typeB, allegations, substantiated] = row;
  const untyped = citations - typeA - typeB;

  const facts = [
    { label: 'Last state visit', value: lastVisit ? longDate(lastVisit) : 'None on file' },
    { label: 'State visits on file', value: visits },
    { label: 'Type A citations', value: typeA },
    { label: 'Type B citations', value: typeB },
    { label: 'Complaint allegations', value: allegations },
    { label: 'Allegations confirmed', value: substantiated },
  ];

  return (
    <section aria-labelledby="inspection-heading" className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 id="inspection-heading" className="text-2xl font-bold text-senior-slate mb-4">
        State inspections and complaints at {facility.name}
      </h2>
      <p className="text-neutral-700 leading-relaxed">
        {visits === 0
          ? `The state's file lists no visits to ${facility.name} yet.`
          : `The state's file lists ${count(visits, 'visit')} to ${facility.name}` +
            (complaintVisits > 0 ? `, including ${complaintVisits} about complaints. ` : '. ') +
            (citations === 0
              ? 'It shows no citations.'
              : `It shows ${count(citations, 'citation')}` +
                (untyped === 0 ? '.' : `, with no type given for ${untyped === citations ? (citations === 1 ? 'it' : 'any') : untyped}.`))}
        {' '}
        {allegations === 0
          ? 'No complaint allegations are listed.'
          : substantiated === 0
            ? `The state looked into ${count(allegations, 'complaint allegation')} and confirmed none.`
            : `The state looked into ${count(allegations, 'complaint allegation')} and confirmed ${substantiated}.`}
      </p>
      <dl className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {facts.map((f) => (
          <div key={f.label} className="flex flex-col-reverse justify-end border border-neutral-200 rounded-lg px-4 py-3">
            <dt className="mt-1 text-sm text-neutral-600">{f.label}</dt>
            <dd className="font-bold text-senior-slate">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-neutral-700 leading-relaxed">
        Type A is the more serious kind: an immediate risk to residents' health, safety or rights. Type B
        could become a risk if it is not fixed. Larger communities usually have more visits and complaints,
        so compare homes of a similar size and read what happened.
      </p>
      <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <a
          href={stateLicenseRecordUrl(facility.license_number)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${linkClass} inline-flex items-center gap-1.5`}
        >
          Read the full state record
          <ExternalLink size={14} aria-hidden="true" />
        </a>
        <Link to="/guides/check-assisted-living-license" className={linkClass}>
          How to read the record
        </Link>
      </p>
      <p className="mt-4 text-sm text-neutral-600">
        Source: California Community Care Licensing file dated {longDate(STATE_FILE_DATE)}, covering about
        five years. Newer visits and corrections appear on the state's site first.
      </p>
    </section>
  );
};

export default InspectionRecord;
