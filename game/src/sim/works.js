// The hourly works: what each building makes this hour given the water at its floor, the stores' spoilage
// and caps, and the damage when the sea swamps a dry trade. Counters sell in crowd.js; this file makes and
// keeps the goods they sell.

import { BASE_CAP, GOODS, ICE_CAP, STOCKED } from '../data/goods.js';
import { BUILDINGS, SWAMP_WEAR } from '../data/buildings.js';
import { book, journal } from './ledger.js';
import { factorOn, weatherOn } from './almanac.js';
import { depthAt, levelsOf, waterState } from './plot.js';
import { crewFactor } from './staff.js';

/** How many of each good the stores can hold. */
export function stockCap(state) {
  return BASE_CAP + ICE_CAP * levelsOf(state, 'ice');
}

/** Spoilage multiplier from ice: 1 with no Ice House, halved by the first level and less after. */
export function iceFactor(state) {
  const levels = levelsOf(state, 'ice');
  return levels === 0 ? 1 : 0.5 / (1 + (levels - 1) * 0.35);
}

/** Output multiplier for a building's condition (a battered building still works, slowly). */
function conditionFactor(b) {
  return 0.4 + 0.6 * b.condition;
}

function addStock(state, good, amount, building) {
  state.stock[good] += amount;
  building.madeToday = (building.madeToday ?? 0) + amount;
}

/** One hour of work for every building. `stamp` labels journal lines. */
export function runWorks(state, stamp) {
  const day = state.day;
  const h = state.water;
  const weather = weatherOn(state.almanac, day);
  const catchF = factorOn(state.almanac, day, 'catch');
  const saltF = factorOn(state.almanac, day, 'salt') * weather.salt;
  const growF = factorOn(state.almanac, day, 'grow');
  for (const b of state.buildings) {
    const spec = BUILDINGS[b.type];
    const ws = waterState(b, h);
    const depth = depthAt(b, h);
    b.water = ws;
    b.working = false;
    const crew = crewFactor(state, b);
    const power = spec.rate * b.level * crew * conditionFactor(b);
    if (ws === 'swamped') {
      const wear = Math.min(b.condition, SWAMP_WEAR);
      if (wear > 0) {
        b.condition -= wear;
        const bill = Math.round(spec.cost * wear * 0.7);
        book(state.ledger, 'flood', bill, b.uid);
        state.cash -= bill;
        if (!b.floodNoted) {
          journal(state.ledger, stamp, `${spec.name} swamped on the ${b.rowName}`, -bill);
          b.floodNoted = true;
        }
      }
      continue;
    }
    if (ws === 'dry' && spec.kind === 'dry') {
      b.floodNoted = false;
      b.condition = Math.min(1, b.condition + 0.02);
    }
    switch (b.type) {
      case 'net': {
        // Nets fish where the water laps the row: from just below the floor to well over it.
        if (depth > -0.9 && depth < 1.8 && crew > 0) {
          addStock(state, 'fish', power * catchF, b);
          b.working = true;
        }
        break;
      }
      case 'bed': {
        if (depth > 0.1) {
          b.store = Math.min(30 * b.level, b.store + spec.rate * b.level * growF * conditionFactor(b));
        } else if (crew > 0 && b.store > 0) {
          const take = Math.min(b.store, 7 * b.level * crew);
          b.store -= take;
          addStock(state, 'oyster', take, b);
          b.working = true;
        }
        break;
      }
      case 'pan': {
        if (depth > 0.05) b.store = 22 * b.level;
        else if (crew > 0 && b.store > 0) {
          const make = Math.min(b.store, power * saltF);
          b.store -= make;
          addStock(state, 'salt', make, b);
          b.working = make > 0.05;
        }
        break;
      }
      case 'smoke': {
        if (ws !== 'dry' || crew === 0) break;
        const spareFish = Math.max(0, state.stock.fish - state.market.reserve.fish * 0.5);
        const batches = Math.min(power, spareFish / 2, state.stock.salt);
        if (batches > 0.05) {
          state.stock.fish -= batches * 2;
          state.stock.salt -= batches;
          addStock(state, 'smoked', batches * 2, b);
          b.working = true;
        }
        break;
      }
      case 'pier': {
        b.working = depth > -0.6 && depth < 2.6 && crew > 0;
        break;
      }
      default:
        b.working = ws === 'dry' && crew > 0;
    }
  }
  spoilAndCap(state, stamp);
}

/** Fresh goods spoil by the hour (less with ice); anything over the store cap is lost. */
function spoilAndCap(state, stamp) {
  const day = state.day;
  const spoilF = factorOn(state.almanac, day, 'spoil') * iceFactor(state);
  const cap = stockCap(state);
  for (const g of STOCKED) {
    const rot = state.stock[g] * GOODS[g].spoil * spoilF;
    let lost = rot;
    state.stock[g] -= rot;
    if (state.stock[g] > cap) {
      lost += state.stock[g] - cap;
      state.stock[g] = cap;
      if (!state.capNoted[g]) {
        journal(state.ledger, stamp, `${GOODS[g].short} store full: overflow lost`);
        state.capNoted[g] = true;
      }
    }
    if (lost > 0) {
      const value = lost * state.market.board[g];
      book(state.ledger, 'spoil', value);
      state.spoiled[g] += lost;
    }
  }
}
