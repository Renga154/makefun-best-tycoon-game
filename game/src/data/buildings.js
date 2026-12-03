// The eleven buildings. Water-workers (nets, beds, pans, piers) earn from the flood; dry trades shut
// when the water reaches their floor and are swamped when it goes deep. Rows are 0 (Mudline) to 5 (Cliff Walk).
//
// cost: marks to build at land price 1 (the row's land multiplier scales it)
// upkeep: marks a day; hands: how many can work there; wage: marks a hand a day
// rate: the building's work per game hour at level 1 with every hand present

export const BUILDINGS = {
  net: {
    name: 'Net Shed', kind: 'water', cost: 140, upkeep: 4, hands: 2, wage: 9, rows: [0, 3], rate: 3.2,
    blurb: 'Catches fish while the tide laps its row.',
  },
  bed: {
    name: 'Oyster Bed', kind: 'water', cost: 220, upkeep: 5, hands: 2, wage: 9, rows: [0, 1], rate: 1.6,
    blurb: 'Grows underwater; harvested when the tide drops.',
  },
  pan: {
    name: 'Salt Pan', kind: 'water', cost: 160, upkeep: 3, hands: 1, wage: 8, rows: [0, 2], rate: 1.7,
    blurb: 'Fills with brine at high water, dries to salt at low.',
  },
  pier: {
    name: 'Ferry Pier', kind: 'water', cost: 520, upkeep: 12, hands: 2, wage: 10, rows: [0, 3], rate: 5,
    blurb: 'Docks ferries, and their rich passengers, when the water reaches it.',
  },
  stall: {
    name: 'Fish Stall', kind: 'dry', cost: 110, upkeep: 3, hands: 1, wage: 8, rows: [0, 5], rate: 9, sells: 'fish',
    blurb: 'Sells fresh fish to the passing crowd.',
  },
  bar: {
    name: 'Oyster Bar', kind: 'dry', cost: 240, upkeep: 6, hands: 2, wage: 9, rows: [1, 5], rate: 8, sells: 'oyster',
    blurb: 'Shucks oysters for the crowd.',
  },
  smoke: {
    name: 'Smokehouse', kind: 'dry', cost: 380, upkeep: 8, hands: 2, wage: 10, rows: [1, 5], rate: 2, sells: 'smoked',
    blurb: '2 fish + 1 salt → 2 smoked sides. They never spoil.',
  },
  chowder: {
    name: 'Chowder House', kind: 'dry', cost: 460, upkeep: 10, hands: 3, wage: 10, rows: [2, 5], rate: 7, sells: 'chowder',
    blurb: 'Fish and oysters into bowls: the best margin on the coast.',
  },
  ice: {
    name: 'Ice House', kind: 'dry', cost: 340, upkeep: 7, hands: 1, wage: 8, rows: [1, 5], rate: 0,
    blurb: 'Halves spoilage and stores 50 more of everything.',
  },
  inn: {
    name: 'Tide Inn', kind: 'dry', cost: 680, upkeep: 14, hands: 3, wage: 11, rows: [3, 5], rate: 6, sells: 'bed',
    blurb: 'Beds for ferry folk who miss the last tide.',
  },
  light: {
    name: 'Lighthouse', kind: 'dry', cost: 900, upkeep: 15, hands: 1, wage: 12, rows: [4, 5], rate: 0,
    blurb: '+35 % ferries, and they still come in fog.',
  },
};

/** The build menu's order: producers first, then counters, then the big works. */
export const BUILD_ORDER = ['net', 'bed', 'pan', 'stall', 'bar', 'smoke', 'chowder', 'ice', 'pier', 'inn', 'light'];

export const MAX_LEVEL = 3;
/** Upgrading to level n costs the build cost times this, times n - 1. */
export const UPGRADE_FACTOR = 0.9;
/** Stilts cost a flat fee plus a share of the building's cost. */
export const STILTS_COST = { base: 90, share: 0.3 };
/** A demolished building returns this share of what was spent on it. */
export const SALVAGE = 0.4;
/** Swamped buildings lose this much condition an hour; repairs cost the build cost times the condition lost. */
export const SWAMP_WEAR = 0.09;
