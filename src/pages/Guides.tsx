import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { SITE_URL } from '../lib/constants';
import { GUIDE_LINKS } from '../lib/guideLinks';
import { buildBreadcrumbSchema, buildPageListSchema } from '../lib/schema';

const TITLE = 'Senior Care Guides for Sacramento Families';
const DESCRIPTION =
  'Plain-language guides for California families: memory care vs. assisted living, small board and care homes, what an RCFE license means, and what Medi-Cal may cover.';

const nextSteps = [
  { label: 'Assisted living in Sacramento', to: '/assisted-living/sacramento' },
  { label: 'Board and care homes by city', to: '/board-and-care-homes' },
  { label: 'Memory care', to: '/memory-care' },
  { label: 'All cities we cover', to: '/communities' },
];

const Guides = () => (
  <div className="flex flex-col min-h-screen">
    <SEO title={TITLE} description={DESCRIPTION} canonical={`${SITE_URL}/guides`} />
    <JsonLd
      data={buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Guides', url: '/guides' },
      ])}
    />
    <JsonLd data={buildPageListSchema(GUIDE_LINKS.map(g => ({ name: g.title, url: g.to })), '/guides')} />

    <Header />
    <main className="flex-grow">
      <section className="bg-sage-50">
        <div className="container-custom py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-neutral-600 mb-6">
            <ol className="flex items-center flex-wrap gap-1">
              <li><Link to="/" className="hover:text-teal-700">Home</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} className="text-neutral-400" /></li>
              <li className="text-neutral-800 font-medium" aria-current="page">Guides</li>
            </ol>
          </nav>
          <div className="max-w-3xl">
            <h1 className="font-serif text-3xl md:text-5xl font-bold text-neutral-800 leading-tight">
              Senior care guides for families
            </h1>
            <p className="mt-5 text-lg text-neutral-700 leading-relaxed">
              Start here if you are helping a parent or spouse find care and the terms are new to you.
              Each guide answers one question and links to its state and nonprofit sources.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="All guides" className="bg-white">
        <div className="container-custom py-12 md:py-16">
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GUIDE_LINKS.map(g => (
              <li key={g.to}>
                <Link
                  to={g.to}
                  className="group block h-full bg-white border border-neutral-200 rounded-xl p-6 hover:border-teal-300 hover:shadow-md transition-all"
                >
                  <h2 className="font-serif text-xl font-semibold text-neutral-800 group-hover:text-teal-700">
                    {g.title}
                  </h2>
                  <p className="mt-2 text-neutral-700 leading-relaxed">{g.blurb}</p>
                  <span className="mt-3 inline-flex items-center text-sm font-medium text-teal-700">
                    Read the guide
                    <ArrowRight size={14} className="ml-1" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="mt-12 font-serif text-2xl font-bold text-neutral-800">Ready to look at homes?</h2>
          <ul className="mt-4 flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2">
            {nextSteps.map(s => (
              <li key={s.to}>
                <Link to={s.to} className="text-teal-700 hover:text-teal-800 font-medium underline underline-offset-2">
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default Guides;
