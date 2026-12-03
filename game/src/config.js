// Fixed numbers every module shares: the logical canvas, the clock, the terraces and the start.
// The canvas is drawn at 1280x720 logical pixels and scaled to fit the window.

export const VIEW = { width: 1280, height: 720 };

/** Screen regions, in logical pixels. */
export const LAYOUT = {
  strip: { x: 0, y: 0, w: 1280, h: 52 },
  plot: { x: 0, y: 52, w: 872, h: 588 },
  chart: { x: 0, y: 640, w: 872, h: 80 },
  panel: { x: 872, y: 52, w: 408, h: 668 },
};

/** Game minutes that pass per real second at 1x; the speed dial multiplies it. */
export const MINUTES_PER_SECOND = 40;
export const SPEEDS = [0, 1, 2, 4];
/** The simulation advances in fixed steps of this many game minutes. */
export const STEP_MINUTES = 2;

export const DAY_MINUTES = 24 * 60;
export const MOON_DAYS = 28;
export const MOONS_PER_YEAR = 12;

/** The six terraces, from the sea up: floor height in metres and the land price multiplier. */
export const ROWS = [
  { key: 'A', name: 'Mudline', floor: 0.6, land: 0.7 },
  { key: 'B', name: 'Low Quay', floor: 1.6, land: 0.85 },
  { key: 'C', name: 'Net Row', floor: 2.6, land: 1.0 },
  { key: 'D', name: 'Market Steps', floor: 3.6, land: 1.25 },
  { key: 'E', name: 'High Quay', floor: 4.6, land: 1.6 },
  { key: 'F', name: 'Cliff Walk', floor: 5.8, land: 2.2 },
];
export const COLUMNS = 8;

/** Terrace geometry on screen: the front edge of row A, each terrace's depth and its riser wall. */
export const TERRACE = { frontA: 596, depth: 62, wall: 24, left: 38, slotW: 100 };

/** Metres of stilts raise a dry building's floor. */
export const STILTS_LIFT = 1.2;
/** A dry building closes once water passes its floor by this much, and is swamped past SWAMP_DEPTH. */
export const WET_DEPTH = 0.15;
export const SWAMP_DEPTH = 0.7;

export const START = { cash: 1200, moon: 0, day: 1, minute: 6 * 60 };

/**
 * Economy knobs over the building table, tuned with tools/simcheck.mjs: building and upgrade prices,
 * wages, daily upkeep, and the harbour dues charged on everything built at each moon's end.
 */
export const ECONOMY = { cost: 1.6, wage: 1.7, upkeep: 1.8, dues: 0.04 };
/** The charter goal: net worth to reach by the end of the sixth moon. */
export const CHARTER_GOAL = 200000;
export const CHARTER_MOONS = 6;
