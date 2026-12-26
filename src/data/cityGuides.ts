/**
 * Hand-written local notes for the city pages. Keep counts out of this text:
 * the numbers beside it are computed from the listings and change with them.
 */
export interface CityGuide {
  /** Short paragraphs on how the choice differs in this city. */
  notes: string[];
  /** Local names for ZIP codes, where the match is well established. */
  zipAreas?: Record<string, string>;
}

export const CITY_GUIDES: Record<string, CityGuide> = {
  sacramento: {
    notes: [
      'Sacramento has the widest choice in the region, so it helps to narrow by area first. Many of the larger communities are in and around Arden-Arcade. Small homes are spread across the city, with the most in Pocket-Greenhaven, the south area, and Vineyard.',
      'A Sacramento mailing address covers more than the city itself. Arden-Arcade and Vineyard, for example, are in unincorporated Sacramento County. That does not change the license: the same state office oversees every home listed here.',
      'Pick the area by who will visit most. A home that is easy for family to reach on a weekday is easier to keep an eye on.',
    ],
    zipAreas: {
      '95831': 'Pocket-Greenhaven',
      '95821': 'Arden-Arcade area',
      '95825': 'Arden-Arcade area',
      '95864': 'Arden-Arcade area',
      '95829': 'Vineyard area',
      '95823': 'Valley Hi and Parkway area',
      '95835': 'North Natomas',
    },
  },
  roseville: {
    notes: [
      'Roseville gives you two quite different choices. Most licensed homes are ordinary houses with up to six residents, and west Roseville has the most of them. Most of the licensed beds are in a much smaller number of large communities, spread across all three of the city\'s ZIP codes.',
      'Roseville is in Placer County, which is not part of California\'s Assisted Living Waiver. If your family will need Medi-Cal to help pay for care, look at homes across the county line in Sacramento County, such as Citrus Heights or Folsom, before you settle on Roseville.',
    ],
    zipAreas: { '95747': 'West Roseville' },
  },
  folsom: {
    notes: [
      'Folsom is a small market with a clear split: a handful of large communities hold most of the licensed beds, and nearly everything else is a house with up to six residents. All of it is in one ZIP code, so you can see several places in one day.',
      'Folsom is in Sacramento County, so the Assisted Living Waiver can apply here. The state\'s list of participating homes, updated in December 2026, includes homes in Folsom. Ask each home whether it takes the waiver and whether it has room.',
      'If nothing fits, El Dorado Hills is the next town east. It is in El Dorado County, where the waiver does not apply.',
    ],
  },
  auburn: {
    notes: [
      'Auburn has fewer homes than the valley cities, but more variety in size. Alongside the six-resident houses and a few large communities, it has several mid-size homes, which are rare in Roseville and Rocklin. They can suit someone who wants more company than a small house without the scale of a large community.',
      'The foothills are more spread out, so check the drive for family and for regular medical visits. It is also fair to ask any foothill home how it handles power shutoffs and wildfire evacuation. California requires every licensed home to have a written emergency plan, and you can ask to see it.',
      'Auburn is in Placer County, which is not part of California\'s Assisted Living Waiver.',
    ],
  },
  rocklin: {
    notes: [
      'Rocklin is mostly a choice between a house with up to six residents and a large community, with little in between. Most of the large communities are in the 95765 ZIP code on the Stanford Ranch and Whitney Ranch side of the city.',
      'Rocklin has no general hospital of its own. The nearest are Sutter Roseville and Kaiser Permanente Roseville, next door in Roseville. If a health plan decides which hospital your parent uses, ask the home which one it normally calls for.',
      'Rocklin is in Placer County, which is not part of California\'s Assisted Living Waiver.',
    ],
  },
};
