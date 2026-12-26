import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import GuideArticle from '../components/GuideArticle';
import type { FaqEntry } from '../lib/schema';
import { STATE_LICENSE_SEARCH_URL } from '../lib/stateLicense';

const PUBLISHED = '2026-12-26';
const MODIFIED = '2026-12-26';

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

const faqEntries: FaqEntry[] = [
  {
    question: 'How do I look up an assisted living license in California?',
    answer:
      "Use the state's free facility search at ccld.dss.ca.gov/carefacilitysearch. Choose “Elderly Assisted Living,” then search by name, street, city or ZIP code, or enter the nine-digit facility number. Select “view” to open the home's record.",
  },
  {
    question: 'What is the difference between a Type A and a Type B citation?',
    answer:
      'A Type A citation is for the most serious violations, where there is an immediate risk to the health, safety or personal rights of residents. A Type B citation is for a violation that could become that kind of risk if it is not corrected, such as poor record keeping or gaps in staff training.',
  },
  {
    question: 'Does an “unsubstantiated” complaint mean nothing happened?',
    answer:
      'No. It means there was not enough evidence to prove a violation. “Unfounded” is the finding that the allegation was false, could not have happened, or had no reasonable basis.',
  },
  {
    question: 'How often does the state inspect assisted living homes?',
    answer:
      'California law calls for an unannounced inspection of every licensed residential care facility for the elderly at least once a year. The state also visits to investigate complaints and to follow up on problems.',
  },
  {
    question: 'How do I report a care home that may not have a license?',
    answer:
      "Contact the state's Community Care Licensing complaint line at 1-844-538-8766 or letusno@dss.ca.gov. If someone is in immediate danger, call 911.",
  },
];

const CheckLicenseGuide = () => (
  <GuideArticle
    slug="check-assisted-living-license"
    section="guides"
    title="How to Check an Assisted Living License in California"
    metaDescription="Look up any California assisted living or board and care home on the state's free search. What license status, Type A and B citations, and complaints mean."
    h1="How to check an assisted living license in California"
    datePublished={PUBLISHED}
    dateModified={MODIFIED}
    faqEntries={faqEntries}
    primaryCta={{ label: 'Browse homes by city', to: '/communities' }}
    intro={
      <>
        <p>
          <strong>
            You can check any California assisted living or board and care home on the
            state&apos;s free <Ext href={STATE_LICENSE_SEARCH_URL}>facility search</Ext>.
          </strong>{' '}
          It shows whether the home is licensed, when the state visited, how many citations it
          received, and what complaint investigations found.
        </p>
        <p>
          Check before you tour, and again before you sign. This guide covers how to find the
          record and how to read it.
        </p>
      </>
    }
  >
    <h2 id="find-the-record">How to find a home&apos;s record</h2>
    <ol>
      <li>
        Open the state&apos;s <Ext href={STATE_LICENSE_SEARCH_URL}>facility search</Ext> and choose{' '}
        <strong>Elderly Assisted Living</strong>. Board and care homes are in this group too.
      </li>
      <li>
        Search by name, street, city or ZIP code. Fill in only one or two boxes, because the
        search works better with less.
      </li>
      <li>
        If you have the <strong>nine-digit facility number</strong>, use that instead. It avoids
        mix-ups between homes with similar names.
      </li>
      <li>
        Select <strong>view</strong> next to the home, and check that the address matches the
        building you plan to visit.
      </li>
    </ol>
    <p>
      The facility number is the license number. State law requires homes to show it in their{' '}
      <Ext href="https://california.public.law/codes/health_and_safety_code_section_1569.681">
        advertising
      </Ext>
      , so it is fair to ask for it. When we have a home&apos;s license number, its page on this
      site shows it and links to the state&apos;s record.
    </p>
    <p>
      If a name brings up nothing, try the street or the city. The name on the sign can differ
      from the name on the license. If you still can&apos;t find the home, ask the owner for the
      number.
    </p>

    <h2 id="license-status">What the license status means</h2>
    <ul>
      <li><strong>Licensed:</strong> the home has a license to operate.</li>
      <li>
        <strong>Pending:</strong> the state is still reviewing an application. The home is not
        licensed yet.
      </li>
      <li>
        <strong>On probation:</strong> the home must meet set terms for a period of time to keep
        its license. It can stay open. Ask what led to the probation and when it ends.
      </li>
      <li>
        <strong>Revocation action pending:</strong> the state has filed a legal action to take
        the license away. The home may stay open while the case is decided.
      </li>
      <li>
        <strong>License suspended:</strong> the state has closed the home because of an
        imminent risk of harm.
      </li>
    </ul>
    <p>
      Look at the license date and the licensee&apos;s name as well. A recent date can mean a new
      home or a new owner, because a buyer has to{' '}
      <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-191/">
        get their own license
      </Ext>
      . In that case, ask who ran the home before and look up that record too.
    </p>

    <h2 id="citations">What Type A and Type B citations mean</h2>
    <p>
      The state cites a home when it finds a violation. The <strong>Citations</strong> tab shows
      how many of each type are on record.
    </p>
    <ul>
      <li>
        <strong>Type A</strong> is the most serious. It means there was an immediate risk to
        residents&apos; health, safety or personal rights. The state&apos;s examples include a lack of care
        or supervision and access to dangerous chemicals.
      </li>
      <li>
        <strong>Type B</strong> is for a violation that could become that kind of risk if it
        isn&apos;t corrected. Examples include poor medical record keeping and gaps in staff
        training.
      </li>
    </ul>
    <p>
      A count doesn&apos;t tell you what happened. Open the <strong>Reports</strong> tab and read the
      facility evaluation reports, starting with the most recent. Each citation names the rule,
      what the inspector saw, and how the home must fix it. Some citations may have been corrected
      or may be under appeal.
    </p>

    <h2 id="complaints">What complaint findings mean</h2>
    <p>
      Anyone can file a complaint, so the number of complaints matters less than what the state
      found. Each allegation gets one of three findings:
    </p>
    <ul>
      <li>
        <strong>Substantiated:</strong> the evidence shows it is more likely than not that the
        allegation is true.
      </li>
      <li>
        <strong>Unsubstantiated:</strong> there wasn&apos;t enough evidence to prove it. This does not
        mean it didn&apos;t happen. Older records may say &quot;inconclusive&quot; for the same
        finding.
      </li>
      <li>
        <strong>Unfounded:</strong> the allegation was false, could not have happened, or had no
        reasonable basis.
      </li>
    </ul>

    <h2 id="what-to-look-for">What to look for</h2>
    <ul>
      <li><strong>Repeats.</strong> Has the home been cited for the same problem more than once?</li>
      <li><strong>Recent Type A citations.</strong> What happened, and what changed afterward?</li>
      <li>
        <strong>Substantiated complaints about care.</strong> Look for falls, medication mistakes,
        neglect or too few staff.
      </li>
      <li>
        <strong>Visit dates.</strong> California law calls for an{' '}
        <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-33/">
          unannounced inspection every year
        </Ext>
        . If the last one was long ago, the record may not reflect the home today.
      </li>
    </ul>
    <div className="guide-callout">
      <p>
        <strong>A clean record is a good start, not a guarantee.</strong> A new home may have had
        few visits. Tour in person, talk with residents and families, and trust what you see.
      </p>
    </div>

    <h2 id="limits">What the website leaves out</h2>
    <p>
      The state says the site holds about{' '}
      <Ext href="https://www.cdss.ca.gov/inforesources/community-care-licensing/facility-search-welcome">
        five years of information
      </Ext>
      . For older records or questions about a citation, call the regional office listed on the
      home&apos;s record. You can also{' '}
      <Ext href="https://www.cdss.ca.gov/inforesources/senior-care-licensing/resources-for-residents-and-families">
        ask to review the home&apos;s file
      </Ext>
      .
    </p>
    <p>
      The home has records to show you as well. It must{' '}
      <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-38/">
        post its licensing reports
      </Ext>{' '}
      from the past 12 months where visitors can see them. Look for them when you tour.
    </p>

    <h2 id="questions">Questions to ask the home</h2>
    <ul>
      <li>What is your license number, and whose name is on the license?</li>
      <li>What was your most recent citation, and what did you change?</li>
      <li>Have you had any substantiated complaints in the past few years?</li>
      <li>May I see your latest licensing report?</li>
    </ul>
    <p>
      A good administrator can answer these calmly. Be careful with anyone who avoids them.
    </p>

    <h2 id="no-license">If a home has no license</h2>
    <p>
      A home that provides care and supervision to older adults needs a{' '}
      <Link to="/guides/what-is-an-rcfe">residential care license (RCFE)</Link>, even if it has
      only a few residents. If you think a home is running without one, or a licensed home is
      breaking the rules, contact the state&apos;s{' '}
      <Ext href="https://cdss.ca.gov/reporting/file-a-complaint/ccld-complaints">
        complaint line
      </Ext>{' '}
      at <a href="tel:+18445388766">1-844-538-8766</a> or{' '}
      <a href="mailto:letusno@dss.ca.gov">letusno@dss.ca.gov</a>. The state says it keeps your
      identity private unless you agree to share it, and visits within 10 days.
    </p>
    <p>
      For concerns about abuse or neglect of a resident, you can also call the Long-Term Care
      Ombudsman crisis line at <a href="tel:+18002314024">1-800-231-4024</a>. If someone is in
      immediate danger, call 911.
    </p>

    <h2 id="sacramento">Checking homes in the Sacramento area</h2>
    <p>
      Start with <Link to="/assisted-living/sacramento">assisted living in Sacramento</Link>, our{' '}
      <Link to="/board-and-care-homes">board and care homes by city</Link>, or{' '}
      <Link to="/communities">every city we cover</Link>. We match our listings to the
      state&apos;s license roster, but a status can change after we check it. Use the state&apos;s
      record as the final word.
    </p>

    <h2 id="sources">Sources</h2>
    <ul>
      <li>
        <Ext href={STATE_LICENSE_SEARCH_URL}>California Department of Social Services: facility search</Ext>{' '}
        (status and citation definitions appear on each home&apos;s record)
      </li>
      <li>
        <Ext href="https://cdss.ca.gov/reporting/file-a-complaint/ccld-complaints">
          California Department of Social Services: make a complaint
        </Ext>
      </li>
      <li>
        <Ext href="https://www.cdss.ca.gov/inforesources/senior-care-licensing/resources-for-residents-and-families">
          California Department of Social Services: resources for residents and families
        </Ext>
      </li>
      <li>
        California Health and Safety Code sections{' '}
        <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-33/">1569.33</Ext>,{' '}
        <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-38/">1569.38</Ext>,{' '}
        <Ext href="https://codes.findlaw.com/ca/health-and-safety-code/hsc-sect-1569-191/">1569.191</Ext> and{' '}
        <Ext href="https://california.public.law/codes/health_and_safety_code_section_1569.681">1569.681</Ext>
      </li>
    </ul>
  </GuideArticle>
);

export default CheckLicenseGuide;
