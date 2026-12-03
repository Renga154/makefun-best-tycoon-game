// The crowd: walkers who arrive on the tideline (the lowest dry terrace), stroll its length past the
// counters, buy what they want at a price they will pay, then climb a terrace or go home. Who arrives
// depends on the water: mud-larks walk the flats at low water, ferry folk step off the piers at high water,
// townsfolk come down the cliff stairs all day, sailors come ashore from the cogs. In the evening, folk
// who want a bed climb the steps to the inn.

import { COLUMNS, ROWS, WET_DEPTH } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { FOLK, BUY_CHANCE, ELASTICITY } from '../data/folk.js';
import { WARES } from '../data/goods.js';
import { askPrice } from './market.js';
import { book, journal } from './ledger.js';
import { banOn, factorOn, weatherOn } from './almanac.js';
import { buildingAt, levelsOf } from './plot.js'; // the slot a walker passes, and lighthouse levels
import { crewFactor } from './staff.js';
import { tidelineRow } from './tide.js';

const MAX_WALKERS = 170;
const WALK_SLOTS_PER_MINUTE = 0.085;
const SHOP_MINUTES = 9;
const POP_MINUTES = 70;
const MAX_STAY_MINUTES = 600;

/** Share of the day's crowd out at each hour: dark at night, full from mid-morning to early evening. */
export function daylight(hour) {
  if (hour < 5) return 0.08;
  if (hour < 9) return 0.08 + ((hour - 5) / 4) * 0.92;
  if (hour < 19) return 1;
  if (hour < 23) return 1 - ((hour - 19) / 4) * 0.88;
  return 0.12;
}

/** Arrivals an hour of each kind of walker right now: the heart of "the tide is the high street". */
export function arrivalRates(state) {
  const day = state.day;
  const hour = Math.floor((state.minute % 1440) / 60);
  const weather = weatherOn(state.almanac, day);
  const light = daylight(hour);
  const renown = 0.55 + state.renown / 80;
  const crowd = factorOn(state.almanac, day, 'crowd') * weather.crowd * renown * light;
  const boats = factorOn(state.almanac, day, 'boats') * weather.boats * (1 + 0.35 * levelsOf(state, 'light'));
  const fogLifted = levelsOf(state, 'light') > 0 && factorOn(state.almanac, day, 'boats') < 0.5 ? 2.2 : 1;
  const tl = tidelineRow(state.water);
  const rates = { lark: 0, town: 10 * crowd, ferry: 0, sailor: 1.6 * crowd * factorOn(state.almanac, day, 'sailors') };
  // Mud-larks need exposed flats: the lower the water, the more of them.
  if (tl <= 1) rates.lark = (tl === 0 ? 12 : 6) * crowd;
  // A few ferry folk come in at high water without a pier; each working pier docks a ferry's worth more.
  if (state.water > 3.3) rates.ferry = 1.4 * boats * light * renown;
  for (const b of state.buildings) {
    if (b.type === 'pier' && b.working) rates.ferry += BUILDINGS.pier.rate * b.level * crewFactor(state, b) * boats * fogLifted * light * renown;
  }
  return rates;
}

function chooseRow(state, rng, tl) {
  const roll = rng();
  let row = tl;
  if (roll > 0.9) row = tl + 2;
  else if (roll > 0.68) row = tl + 1;
  return Math.min(row, ROWS.length - 1);
}

function spawn(state, rng, folk, tl, pierCol) {
  if (state.walkers.length >= MAX_WALKERS || tl >= ROWS.length) return;
  const spec = FOLK[folk];
  const row = folk === 'lark' ? tl : chooseRow(state, rng, tl);
  let x;
  let dir;
  if (pierCol !== null) {
    x = pierCol + 0.5;
    dir = rng.chance(0.5) ? 1 : -1;
  } else if (folk === 'lark') {
    x = rng() * COLUMNS;
    dir = rng.chance(0.5) ? 1 : -1;
  } else {
    const left = rng.chance(0.5);
    x = left ? -0.5 : COLUMNS + 0.5;
    dir = left ? 1 : -1;
  }
  const taste = {};
  for (const w of Object.keys(spec.wants)) taste[w] = spec.wants[w] * (0.5 + rng());
  state.ledger.today.customers += 1;
  state.ledger.moon.customers += 1;
  state.walkers.push({
    id: state.nextWalkerId++,
    folk,
    row,
    x,
    dir,
    purse: rng.int(spec.purse[0], spec.purse[1]),
    taste,
    bought: [],
    wait: 0,
    seek: false,
    mood: null,
    moodAt: 0,
    born: state.minute,
    look: rng(),
  });
}

/** Spawn this step's arrivals from the running fractional counts. */
export function arrive(state, rng, minutes) {
  const rates = arrivalRates(state);
  const tl = tidelineRow(state.water);
  for (const folk of ['lark', 'town', 'sailor']) {
    state.arrivalAcc[folk] += (rates[folk] * minutes) / 60;
    while (state.arrivalAcc[folk] >= 1) {
      state.arrivalAcc[folk] -= 1;
      spawn(state, rng, folk, tl, null);
    }
  }
  state.arrivalAcc.ferry += (rates.ferry * minutes) / 60;
  const piers = state.buildings.filter((b) => b.type === 'pier' && b.working);
  while (state.arrivalAcc.ferry >= 1) {
    state.arrivalAcc.ferry -= 1;
    spawn(state, rng, 'ferry', tl, piers.length ? rng.pick(piers).col : null);
  }
  state.lastRates = rates;
}

function wareAvailable(stock, ware) {
  if (ware === 'chowder') return (stock.fish >= 1 || stock.smoked >= 1) && stock.oyster >= 0.5;
  if (ware === 'bed') return true;
  return stock[ware] >= 1;
}

function consume(stock, ware) {
  if (ware === 'chowder') {
    if (stock.fish >= 1) stock.fish -= 1;
    else stock.smoked -= 1;
    stock.oyster -= 0.5;
  } else if (ware !== 'bed') stock[ware] -= 1;
}

function pop(state, kind, w, amount) {
  state.pops.push({ kind, row: w.row, x: w.x, amount, born: state.minute });
}

/** Counter capacity this hour: sales a building can make with its crew and condition. */
function capacity(state, b) {
  return BUILDINGS[b.type].rate * b.level * crewFactor(state, b) * (0.4 + 0.6 * b.condition);
}

/** A walker reaches a counter: maybe buy. Returns true when they stop to be served. */
function tryBuy(state, rng, w, b) {
  const spec = BUILDINGS[b.type];
  const ware = spec.sells;
  if (!ware || w.bought.includes(ware) || b.water !== 'dry' || crewFactor(state, b) === 0) return false;
  const hour = Math.floor((state.minute % 1440) / 60);
  if (ware === 'bed' && (hour < 16 || b.rooms >= spec.rate * b.level)) return false;
  if (ware !== 'bed' && b.served >= capacity(state, b)) return false;
  const want = w.taste[ware] ?? 0;
  if (want <= 0.05) return false;
  if (banOn(state.almanac, state.day) === ware) return false;
  if (!wareAvailable(state.stock, ware)) {
    if (want > 0.35) {
      state.ledger.today.turnedAway += 1;
      state.ledger.moon.turnedAway += 1;
      state.renown = Math.max(0, state.renown - 0.012);
      w.mood = 'empty';
      w.moodAt = state.minute;
      b.missed = (b.missed ?? 0) + 1;
    }
    return false;
  }
  const price = askPrice(state.market, ware);
  if (price > w.purse) return false;
  const dial = state.market.dial[ware];
  const feast = ware === 'chowder' ? factorOn(state.almanac, state.day, 'chowder') : 1;
  const chance = Math.min(0.97, want * BUY_CHANCE * Math.pow(1 / dial, ELASTICITY) * feast);
  if (!rng.chance(chance)) {
    if (dial >= 1.3) {
      w.mood = 'dear';
      w.moodAt = state.minute;
      state.renown = Math.max(0, state.renown - 0.015);
    }
    return false;
  }
  consume(state.stock, ware);
  w.purse -= price;
  w.bought.push(ware);
  state.cash += price;
  book(state.ledger, 'sale', price, b.uid, ware);
  b.served += 1;
  if (ware === 'bed') b.rooms += 1;
  state.renown = Math.min(100, Math.max(0, state.renown + (dial <= 1.0 ? 0.035 : dial >= 1.3 ? -0.03 : 0.012)));
  const inspected = factorOn(state.almanac, state.day, 'inspector') > 1;
  if (inspected && dial > 1.3 && !state.finedToday[ware]) {
    state.finedToday[ware] = true;
    const fine = 60;
    state.cash -= fine;
    book(state.ledger, 'fines', fine);
    journal(state.ledger, state.clock, `Guild fine: ${WARES[ware].name} over 130 %`, -fine);
  }
  pop(state, 'coin', w, price);
  w.wait = ware === 'bed' ? 9999 : SHOP_MINUTES;
  return true;
}

/** The inn a walker heads for in the evening, if any has rooms. */
function innWithRoom(state) {
  for (const b of state.buildings) if (b.type === 'inn' && b.water === 'dry' && b.rooms < BUILDINGS.inn.rate * b.level && crewFactor(state, b) > 0) return b;
  return null;
}

/** Move every walker one step and let them shop. */
export function walk(state, rng, minutes) {
  const hour = Math.floor((state.minute % 1440) / 60);
  const keep = [];
  for (const w of state.walkers) {
    const speed = WALK_SLOTS_PER_MINUTE * FOLK[w.folk].speed * minutes;
    // Rising water drives walkers up the steps; above the Cliff Walk they go home.
    while (w.row < ROWS.length && state.water > ROWS[w.row].floor + WET_DEPTH) w.row += 1;
    if (w.row >= ROWS.length) continue;
    if (w.wait > 0) {
      w.wait -= minutes;
      if (w.wait >= 9000) continue;
      if (w.wait > 0) {
        keep.push(w);
        continue;
      }
    }
    if (!w.seek && hour >= 17 && (w.taste.bed ?? 0) > 0.3 && !w.bought.includes('bed')) {
      const inn = innWithRoom(state);
      if (inn) {
        w.seek = true;
        w.goal = inn.uid;
      }
    }
    // Nobody strolls for ever: after ten hours ashore a walker heads home.
    if (state.minute - w.born > MAX_STAY_MINUTES) continue;
    if (w.seek) {
      const inn = state.byUid.get(w.goal);
      if (!inn || inn.water !== 'dry' || inn.rooms >= BUILDINGS.inn.rate * inn.level) w.seek = false;
      else if (w.row !== inn.row) {
        const edge = w.x < COLUMNS / 2 ? -0.5 : COLUMNS + 0.5;
        w.dir = edge < w.x ? -1 : 1;
        if (Math.abs(w.x - edge) < speed + 0.01) {
          w.row += w.row < inn.row ? 1 : -1;
          w.x = edge;
        }
      } else w.dir = inn.col + 0.5 < w.x ? -1 : 1;
    }
    const before = w.x;
    w.x += w.dir * speed;
    const lo = Math.min(before, w.x);
    const hi = Math.max(before, w.x);
    for (let col = 0; col < COLUMNS; col += 1) {
      const centre = col + 0.5;
      if (centre > lo && centre <= hi) {
        const b = buildingAt(state, w.row, col);
        if (b && tryBuy(state, rng, w, b)) {
          w.x = centre;
          if (w.seek && b.type === 'inn') w.seek = false;
          break;
        }
      }
    }
    if (w.x < -0.7 || w.x > COLUMNS + 0.7) {
      if (w.seek) {
        w.x = Math.max(-0.6, Math.min(COLUMNS + 0.6, w.x));
      } else if (w.row + 1 < ROWS.length && rng.chance(0.3)) {
        w.row += 1;
        w.dir = -w.dir;
      } else continue;
    }
    keep.push(w);
  }
  state.walkers = keep;
  state.pops = state.pops.filter((p) => state.minute - p.born < POP_MINUTES);
}

/** Reset each counter's hourly service count. */
export function newHour(state) {
  for (const b of state.buildings) b.served = 0;
}

/** Noon: yesterday's inn guests check out. */
export function checkout(state) {
  for (const b of state.buildings) b.rooms = 0;
  state.walkers = state.walkers.filter((w) => w.wait < 9000);
}
