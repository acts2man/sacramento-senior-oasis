import { Link } from 'react-router-dom';
import GuideArticle from '../components/GuideArticle';
import type { FaqEntry } from '../lib/schema';
import { STATE_LICENSE_SEARCH_URL } from '../lib/stateLicense';

const PUBLISHED = '2026-05-22';
const MODIFIED = '2026-12-26';

const faqEntries: FaqEntry[] = [
  {
    question: 'What does RCFE stand for?',
    answer:
      'RCFE stands for Residential Care Facility for the Elderly. It is California\'s licensing category for non-medical residential senior care, regulated by the Department of Social Services\' Community Care Licensing Division (CDSS/CCLD).',
  },
  {
    question: 'Is RCFE the same as assisted living?',
    answer:
      'In California, yes — what most people call assisted living or memory care is, on paper, an RCFE. The license category covers both large communities (50+ apartments) and small board and care homes (typically six residents in a private house). Skilled nursing facilities are licensed separately by the California Department of Public Health.',
  },
  {
    question: 'How do I verify a facility\'s RCFE license?',
    answer:
      "Use the state's free facility search at ccld.dss.ca.gov/carefacilitysearch. Choose “Elderly Assisted Living,” then search by name, city or license number to see the home's license status, capacity, inspections and citations. Verifying the license is a basic step before touring or moving in.",
  },
  {
    question: 'What does an RCFE license actually cover?',
    answer:
      "An RCFE license authorizes the facility to provide non-medical care: help with daily living tasks, medication assistance, meals, housekeeping, and social activities. RCFEs do not provide skilled medical care — those services come from outside healthcare providers (a primary doctor, a home health agency, hospice) when needed.",
  },
  {
    question: 'What does it mean if an RCFE is "on probation"?',
    answer:
      "It means CDSS has placed conditions on the facility's license because of significant compliance issues. The facility can still operate, but is being monitored. Probation is a meaningful flag — read the public citation record before considering a community with that status, and ask the administrator directly what changed and what's been done to fix it.",
  },
];

const WhatIsAnRcfeGuide = () => (
  <GuideArticle
    slug="what-is-an-rcfe"
    section="guides"
    title="RCFE Meaning: What Is an RCFE in California?"
    metaDescription="RCFE means Residential Care Facility for the Elderly, California's assisted living license. See what it covers and how it differs from a nursing home."
    h1="RCFE meaning: what is an RCFE in California?"
    datePublished={PUBLISHED}
    dateModified={MODIFIED}
    faqEntries={faqEntries}
    primaryCta={{
      label: 'See license-verified communities',
      to: '/locations',
    }}
    intro={
      <>
        <p>
          <strong>RCFE means Residential Care Facility for the Elderly.</strong> It is the
          California state license for homes that give older adults a room, meals, supervision,
          and help with daily tasks such as bathing, dressing, and medications. An RCFE is not a
          nursing home.
        </p>
        <p>
          If you are looking at assisted living, memory care, or a board and care home in
          California, you are almost always looking at an RCFE. A six-bedroom house and a
          200-resident community can hold the same license. This guide explains what the license
          covers, how an RCFE differs from other kinds of care, and how to check one before you
          visit.
        </p>
      </>
    }
  >
    <h2 id="what-it-stands-for">What RCFE stands for</h2>
    <p>
      RCFE is the acronym for <strong>Residential Care Facility for the Elderly</strong>.
      It is the formal name used in California's Health and Safety Code for a
      non-medical home that provides care and supervision mainly to people age 60 and over.
      State rules allow some younger residents if their needs fit with everyone else's.
    </p>
    <p>
      The license is issued by the{' '}
      <a
        href="https://www.cdss.ca.gov/inforesources/community-care-licensing"
        target="_blank"
        rel="noopener noreferrer"
      >
        California Department of Social Services, Community Care Licensing Division
      </a>{' '}
      (CDSS/CCLD). CDSS sets the regulations, processes the license, conducts
      inspections, investigates complaints, and posts the facility's record publicly.
    </p>

    <h2 id="what-it-covers">What an RCFE license covers</h2>
    <p>
      An RCFE is authorized to provide <em>care and supervision</em> — non-medical
      assistance for older adults. In day-to-day terms that means:
    </p>
    <ul>
      <li>Help with bathing, dressing, grooming, and toileting</li>
      <li>Medication assistance (storage, reminders, and supervised self-administration)</li>
      <li>Meals and snacks, usually three meals a day plus snacks</li>
      <li>Housekeeping, laundry, and basic maintenance</li>
      <li>Activities, social engagement, and transportation to appointments</li>
      <li>24-hour staff presence and supervision</li>
    </ul>
    <p>
      RCFEs <strong>do not</strong> provide skilled medical care. They are not nursing
      homes. Wound care, IV therapy, ventilator care, and similar medical services come
      from outside providers — a visiting home-health agency, a hospice agency, or the
      resident's own doctor — when needed.
    </p>
    <p>
      Some RCFEs hold additional approvals from CDSS that let them serve residents
      with specific needs:
    </p>
    <ul>
      <li>
        <strong>Dementia / Alzheimer's care.</strong> RCFEs that accept or retain
        residents with Alzheimer's or another dementia must meet additional CDSS care
        requirements and operate under an approved dementia-specific plan of operation.
        California's updated dementia-care regulations for RCFEs took effect{' '}
        <strong>January 1, 2025</strong>, raising training, staffing, and care-plan
        standards across the state.
      </li>
      <li>
        <strong>Hospice / end-of-life care.</strong> Under specific CDSS conditions and
        with the required approval, an RCFE may accept or retain a terminally ill
        resident who has elected hospice, coordinating with a licensed hospice agency so
        the resident can remain at the community rather than transfer to a nursing
        facility.
      </li>
      <li>
        <strong>Restricted health condition</strong> approvals — for residents needing
        certain non-skilled procedures that would otherwise be outside RCFE scope.
      </li>
    </ul>
    <p>
      Each of these is a regulated specialty that requires CDSS approval. If a specific
      need matters for your family, confirm a given community's approvals directly with
      CDSS Community Care Licensing before relying on a marketing description.
    </p>

    <h2 id="rcfe-vs-nursing-home">RCFE vs. nursing home and other care</h2>
    <p>
      Families often hear several names for what sounds like the same thing. The license tells
      you which kind of care a place is allowed to give.
    </p>
    <table>
      <thead>
        <tr>
          <th>What people call it</th>
          <th>License</th>
          <th>Who it is for</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Assisted living, memory care, board and care</td>
          <td>RCFE, from the Department of Social Services</td>
          <td>Older adults who need daily help but not round-the-clock nursing</td>
        </tr>
        <tr>
          <td>Nursing home</td>
          <td>Skilled nursing facility, from the Department of Public Health</td>
          <td>People who need nursing care or rehab after a hospital stay</td>
        </tr>
        <tr>
          <td>Adult residential facility (ARF)</td>
          <td>ARF, from the Department of Social Services</td>
          <td>Adults ages 18 to 59 who need daily help</td>
        </tr>
      </tbody>
    </table>

    <h2 id="sizes">RCFEs vary widely in size</h2>
    <p>
      The license category covers buildings that look almost nothing like each other.
      Each RCFE's exact licensed capacity is set by its individual CDSS license — from
      small <strong>six-resident board and care homes</strong> in a converted
      single-family house, to large <strong>communities serving a hundred or more
      residents</strong> in a purpose-built apartment building. When we match a home to
      the state list, its page here shows the number of residents its license allows.
    </p>
    <p>
      Both ends of the size spectrum hold the same RCFE license; the experience is very
      different. For families weighing the trade-offs, see our guide to{' '}
      <Link to="/guides/board-and-care-vs-assisted-living">
        board and care vs. assisted living
      </Link>.
    </p>

    <h2 id="how-to-verify">How to verify any RCFE license</h2>
    <p>
      Anyone can verify a California RCFE in a few minutes. The CDSS Community Care
      Licensing search is public and free.
    </p>
    <ol>
      <li>
        Open the state's{' '}
        <a href={STATE_LICENSE_SEARCH_URL} target="_blank" rel="noopener noreferrer">
          facility search
        </a>{' '}
        and choose <strong>Elderly Assisted Living</strong>.
      </li>
      <li>
        Search by name, street, city, or ZIP code, or enter the nine-digit facility number,
        which is the license number.
      </li>
      <li>
        Check the <strong>license status</strong>, the licensed capacity, and the{' '}
        <strong>inspections, citations, and complaints</strong>.
      </li>
    </ol>
    <p>
      Home pages on this site show the license number and link to the state's own record when
      we have matched the license. Check the state record yourself before you sign an
      agreement. Our guide to{' '}
      <Link to="/guides/check-assisted-living-license">
        checking an assisted living license
      </Link>{' '}
      explains the search step by step and what citations and complaints mean.
    </p>

    <div className="guide-callout">
      <p>
        <strong>Red flag to watch for:</strong> a community that won't share its license
        number, or whose status on the state site is anything other than &quot;Licensed.&quot;
        Active probation or unresolved serious citations are reasons to ask hard
        questions or move on.
      </p>
    </div>

    <h2 id="how-this-applies-in-sacramento">How this applies in Sacramento</h2>
    <p>
      The Sacramento metro has hundreds of RCFE-licensed senior care homes, from large
      assisted living communities to small 6-bed board and care houses. We match
      the listings in this directory to the CDSS roster and show the license number and
      status on each home's page when we find a match. Records change, so look the home
      up on the state site before you decide.
    </p>
    <p>
      To browse by city: {' '}
      <Link to="/assisted-living/sacramento">Sacramento</Link>,{' '}
      <Link to="/assisted-living/elk-grove">Elk Grove</Link>,{' '}
      <Link to="/assisted-living/roseville">Roseville</Link>,{' '}
      <Link to="/assisted-living/folsom">Folsom</Link>,{' '}
      <Link to="/assisted-living/carmichael">Carmichael</Link>,{' '}
      <Link to="/assisted-living/citrus-heights">Citrus Heights</Link>,{' '}
      <Link to="/assisted-living/rancho-cordova">Rancho Cordova</Link>, or see the{' '}
      <Link to="/board-and-care-homes/sacramento">small board and care homes in
      Sacramento</Link>.
    </p>
    <p>
      If you're new to all of this and want to talk it through, our placement advisors
      are based in Sacramento and the service is free to families.{' '}
      <Link to="/contact">Request a callback</Link>.
    </p>

    <h2 id="sources">Authoritative sources</h2>
    <ul>
      <li>
        <a
          href="https://www.cdss.ca.gov/inforesources/community-care-licensing"
          target="_blank"
          rel="noopener noreferrer"
        >
          CA Department of Social Services — Community Care Licensing Division
        </a>{' '}
        (regulations, license verification, citation history)
      </li>
      <li>
        <a
          href="https://www.cdss.ca.gov/inforesources/community-care-licensing/policies-and-regulations/laws-and-regulations"
          target="_blank"
          rel="noopener noreferrer"
        >
          Title 22 Regulations — RCFE rules
        </a>{' '}
        (the full text of what RCFEs are legally required to do)
      </li>
      <li>
        <a
          href="https://canhr.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          California Advocates for Nursing Home Reform (CANHR)
        </a>{' '}
        (resident rights and complaint resources)
      </li>
    </ul>
  </GuideArticle>
);

export default WhatIsAnRcfeGuide;
