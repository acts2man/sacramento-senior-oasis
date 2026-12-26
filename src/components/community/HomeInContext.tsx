import { locations } from '../../data/locations';
import type { Facility } from '../../types/facility';

/** One sentence placing the home among the others we list in its city. */
const HomeInContext = ({ facility }: { facility: Facility }) => {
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

export default HomeInContext;
