/** The family guides, listed once so every surface links to the same set. */
export interface GuideLink {
  title: string;
  blurb: string;
  to: string;
}

export const GUIDE_LINKS: GuideLink[] = [
  {
    title: 'Assisted living vs. memory care',
    blurb: 'Side-by-side comparison, who needs which, and how to decide.',
    to: '/guides/assisted-living-vs-memory-care',
  },
  {
    title: 'Board and care vs. assisted living',
    blurb: 'Small 6-bed homes vs. larger communities — the trade-offs.',
    to: '/guides/board-and-care-vs-assisted-living',
  },
  {
    title: 'What is an RCFE?',
    blurb: "California's senior care license explained, and what it does and doesn't cover.",
    to: '/guides/what-is-an-rcfe',
  },
  {
    title: 'How to check a home\'s license',
    blurb: 'Find any home on the state\'s free search, and read its citations and complaints.',
    to: '/guides/check-assisted-living-license',
  },
  {
    title: 'Does Medi-Cal pay for assisted living?',
    blurb: "What Medi-Cal covers, what the Assisted Living Waiver does, and what doesn't qualify.",
    to: '/resources/medi-cal-and-assisted-living',
  },
];
