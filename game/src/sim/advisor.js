// The harbour master's advice: one line, the most pressing thing about the town right now, read from the
// world (empty counters, buildings the sea keeps taking, a surge on the almanac, rotting stock).

import { ROWS } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { upcomingAfter } from './almanac.js';
import { countOf } from './plot.js';
import { dayHighWater } from './tide.js';
import { stockCap } from './works.js';

/** The single most useful line of advice for the state of the town. */
export function adviceFor(state) {
  const counters = state.buildings.filter((b) => BUILDINGS[b.type].sells);
  if (state.buildings.length === 0) return 'Start with a Fish Stall on a plot that stays dry, then a Net Shed where the water laps.';
  if (countOf(state, 'stall') > 0 && countOf(state, 'net') === 0) return 'Your stalls need fish: a Net Shed on rows A–D fills its nets while the tide laps its row.';
  const surge = upcomingAfter(state.almanac, state.day).find((e) => e.fx.surge);
  if (surge) {
    const hw = dayHighWater(surge.start, state.surgeOf).height;
    return `${surge.title} in ${surge.start - state.day} days: high water ${hw.toFixed(1)} m. Stilt or move anything below it.`;
  }
  const battered = state.buildings.find((b) => BUILDINGS[b.type].kind === 'dry' && !b.stilts && b.condition < 0.75);
  if (battered) return `The ${BUILDINGS[battered.type].name} on the ${ROWS[battered.row].name} keeps flooding: raise it on stilts (S).`;
  if (counters.length > 0 && state.stock.fish < 2 && countOf(state, 'net') < 3) return 'Counters stand empty: more Net Sheds, or more hands on the ones you have.';
  if (state.stock.fish > stockCap(state) * 0.8 && countOf(state, 'ice') === 0) return 'Fish is rotting in full stores: an Ice House halves spoilage and stores 50 more.';
  if (countOf(state, 'bed') === 0 && state.cash > 400) return 'Oyster Beds on the Mudline grow underwater and are picked at low water. Oysters sell dear.';
  if (countOf(state, 'chowder') === 0 && state.cash > 1500) return 'A Chowder House turns fish and oysters into the best margin on the coast.';
  if (countOf(state, 'pier') === 0 && state.cash > 1500) return 'A Ferry Pier docks ferries at high water, and ferry folk carry the fattest purses.';
  if (state.renown < 22) return 'Renown is low: dear prices and empty counters send the crowd elsewhere.';
  return 'Watch the gold HIGH STREET band: it climbs and falls with the tide, and your crowd goes with it.';
}
