// Prices. Counter prices are the fair price times the player's dial; the fair price drifts with the
// Exchange board. The board itself follows the tide: at springs every net on the coast fills and fish is
// cheap; at neaps it is dear. Salt runs the other way (spring tides flood the pans up and down the coast).
// At 18:00 the Exchange cog buys any surplus over the reserve at the board price.

import { GOODS, STOCKED, WARES, WARE_IDS, DIAL } from '../data/goods.js';
import { amplitude } from './tide.js';
import { boardFactorOn } from './almanac.js';

/** Fresh market moods: a random walk per good around 1. */
export function createMarket() {
  const mood = {};
  for (const g of STOCKED) mood[g] = 1;
  const dial = {};
  for (const w of WARE_IDS) dial[w] = 1;
  const reserve = { fish: 24, oyster: 16, salt: 20, smoked: 12 };
  const history = {};
  for (const g of STOCKED) history[g] = [];
  return { mood, dial, reserve, history, board: { ...Object.fromEntries(STOCKED.map((g) => [g, GOODS[g].board])) } };
}

/** How springy a day is, 0 at neaps to 1 at springs. */
export function springness(day) {
  return (amplitude(day) - 0.5) / 1.9;
}

/** Recompute the day's Exchange board from moods, the tide and the almanac. */
export function postBoard(market, almanac, day, rng) {
  const s = springness(day);
  for (const g of STOCKED) {
    market.mood[g] = Math.min(1.35, Math.max(0.7, market.mood[g] + (rng() - 0.5) * 0.12 + (1 - market.mood[g]) * 0.15));
    let tideBias = 1;
    if (g === 'fish') tideBias = 1.2 - 0.4 * s;
    if (g === 'oyster') tideBias = 1.1 - 0.2 * s;
    if (g === 'salt') tideBias = 0.85 + 0.3 * (1 - s);
    const price = GOODS[g].board * market.mood[g] * tideBias * boardFactorOn(almanac, day, g);
    market.board[g] = Math.round(price * 100) / 100;
    market.history[g].push(market.board[g]);
    if (market.history[g].length > 56) market.history[g].shift();
  }
}

/** The fair counter price of a ware today: retail, nudged by the board's mood. */
export function fairPrice(market, ware) {
  const base = WARES[ware].retail;
  if (ware === 'chowder') return base * (0.85 + 0.15 * market.mood.fish);
  if (ware === 'bed') return base;
  return base * (0.75 + 0.25 * (market.board[ware] / GOODS[ware].board));
}

/** What a counter asks: the fair price times the dial, rounded to whole marks. */
export function askPrice(market, ware) {
  return Math.max(1, Math.round(fairPrice(market, ware) * market.dial[ware]));
}

/** Turn a ware's dial one notch up (+1) or down (-1). */
export function nudgeDial(market, ware, direction) {
  const next = Math.round((market.dial[ware] + direction * DIAL.step) * 10) / 10;
  market.dial[ware] = Math.min(DIAL.max, Math.max(DIAL.min, next));
}

/** The 18:00 export: sell everything over the reserve at the board price. Returns [{ good, units, marks }]. */
export function exportSurplus(market, stock) {
  const sold = [];
  for (const g of STOCKED) {
    const units = Math.floor(stock[g] - market.reserve[g]);
    if (units <= 0) continue;
    stock[g] -= units;
    sold.push({ good: g, units, marks: Math.round(units * market.board[g]) });
  }
  return sold;
}
