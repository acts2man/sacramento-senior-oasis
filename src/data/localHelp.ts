/**
 * Public agencies families can call. Only counties whose services were checked
 * on the state's own county page are listed; add others after checking them.
 *
 * Checked December 2026: aging.ca.gov "Find Services in My County" (Sacramento
 * and Placer), agencyonaging.specialdistrict.org, dhcs.ca.gov.
 */
export interface LocalHelp {
  name: string;
  phone: string;
  what: string;
  url?: string;
}

const AREA_4: LocalHelp[] = [
  {
    name: 'Long-Term Care Ombudsman',
    phone: '916-376-8910',
    what: 'Looks into complaints and speaks up for people who live in care homes. After hours, call the state CRISISline at 800-231-4024.',
    url: 'https://agencyonaging.specialdistrict.org/long-term-ombudsman-services',
  },
  {
    name: 'Agency on Aging Area 4',
    phone: '916-486-1876',
    what: 'The public agency for older adults. Ask about caregiver support, meals, and rides.',
  },
  {
    name: 'HICAP Medicare counseling',
    phone: '916-376-8915',
    what: 'Free help with Medicare. Medicare does not pay for assisted living, but it still covers doctors and hospital care.',
  },
  {
    name: 'Aging and Disability Resource Connection',
    phone: '800-211-4545',
    what: 'Helps you sort through care at home, benefits, and other options before you choose a move.',
  },
];

const LOCAL_HELP: Record<string, LocalHelp[]> = { Sacramento: AREA_4, Placer: AREA_4 };

export const localHelpFor = (county: string): LocalHelp[] => LOCAL_HELP[county] ?? [];

export const COUNTY_SERVICES_URL = 'https://www.aging.ca.gov/Find_Services_in_My_County/';

/** Of the counties we cover, only Sacramento is in the Assisted Living Waiver. */
export const hasAssistedLivingWaiver = (county: string): boolean => county === 'Sacramento';
export const ALW_URL = 'https://www.dhcs.ca.gov/services/ltc/Pages/AssistedLivingWaiver.aspx';
export const ALW_HOMES_URL = 'https://www.dhcs.ca.gov/services/ltc/Pages/List-of-Approved-RCFE-ARF.aspx';

/** CareScout Cost of Care Survey 2025: private one-bedroom, monthly median. */
export const STATE_MEDIAN = {
  california: 7000,
  national: 6200,
  source: 'CareScout Cost of Care Survey, 2025',
  url: 'https://www.carescout.com/cost-of-care',
};
