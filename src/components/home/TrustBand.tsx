import { ShieldCheck, DollarSign, Users, FileSearch } from 'lucide-react';

const ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Checked against state records',
    body: 'We match listings to the California Community Care Licensing (CDSS) roster and show the license number when we have a match.',
  },
  {
    icon: DollarSign,
    title: 'Prices where homes share them',
    body: 'Most small homes only quote by phone. When a listing has a starting price, we show it.',
  },
  {
    icon: Users,
    title: 'Local advisors',
    body: 'Sacramento-based placement team, not a national call center.',
  },
  {
    icon: FileSearch,
    title: 'Probation is shown, not hidden',
    body: 'If the state roster lists a home as on probation, its page says so, with a link to look up the state record.',
  },
];

const TrustBand = () => (
  <section
    aria-label="Why families trust this directory"
    className="bg-teal-900 text-white"
  >
    <div className="container-custom py-12 md:py-16">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {ITEMS.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex flex-col gap-3">
            <div className="bg-white/10 rounded-lg w-12 h-12 flex items-center justify-center">
              <Icon size={24} className="text-coral-300" aria-hidden="true" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-white">{title}</h3>
            <p className="text-white/80 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default TrustBand;
