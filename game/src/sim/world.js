// The world: the whole state of a Saltmark charter and the clock that drives it. advance() runs the
// simulation in fixed two-minute steps: the tide, arrivals and walking every step; the works every hour;
// noon checkout, the 18:00 Exchange and the midnight books each day; the Moon Ledger every 28 days.

import { CHARTER_GOAL, CHARTER_MOONS, DAY_MINUTES, ECONOMY, MOON_DAYS, START, STEP_MINUTES } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOODS, STOCKED } from '../data/goods.js';
import { MOONS } from '../data/names.js';
import { activeOn, almanacDawn, createAlmanac, factorOn, surgeOn } from './almanac.js';
import { arrive, checkout, newHour, walk } from './crowd.js';
import { book, closeDay, closeMoon, createLedger, incomeOf, journal, profitOf, runningCostOf } from './ledger.js';
import { createMarket, exportSurplus, postBoard } from './market.js';
import { createGrid, upkeepOf, waterState } from './plot.js';
import { createRng } from '../rng.js';
import { refillBoard, wageBill } from './staff.js';
import { dayHighWater, tideHeight } from './tide.js';
import { runWorks } from './works.js';

/** A new charter: cash, empty terraces, the almanac's first days, four applicants at the gate. */
export function createState(seed) {
  const rng = createRng(seed);
  const state = {
    seed,
    rng,
    minute: START.minute,
    day: 0,
    clock: '',
    cash: START.cash,
    stock: { fish: 12, oyster: 6, salt: 8, smoked: 0 },
    spoiled: { fish: 0, oyster: 0, salt: 0, smoked: 0 },
    capNoted: {},
    grid: createGrid(),
    buildings: [],
    byUid: new Map(),
    nextUid: 1,
    hands: [],
    applicants: [],
    nextHandId: 1,
    walkers: [],
    nextWalkerId: 1,
    arrivalAcc: { lark: 0, town: 0, ferry: 0, sailor: 0 },
    lastRates: { lark: 0, town: 0, ferry: 0, sailor: 0 },
    pops: [],
    renown: 25,
    water: 0,
    market: createMarket(),
    almanac: createAlmanac(rng),
    ledger: createLedger(),
    finedToday: {},
    hourly: [],
    notices: [],
    charter: 'open',
  };
  state.surgeOf = (day) => surgeOn(state.almanac, day);
  state.water = tideHeight(state.minute, state.surgeOf);
  postBoard(state.market, state.almanac, 0, rng);
  refillBoard(state, rng);
  setClock(state);
  journal(state.ledger, state.clock, `Charter granted: ${START.cash} mk and six empty terraces`, START.cash);
  return state;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

/** The moon (0-based), the day of the moon (1-28) and the time of day for an absolute minute. */
export function calendar(minute) {
  const day = Math.floor(minute / DAY_MINUTES);
  const m = minute % DAY_MINUTES;
  return { day, moon: Math.floor(day / MOON_DAYS), dayOfMoon: (day % MOON_DAYS) + 1, hour: Math.floor(m / 60), min: m % 60 };
}

function setClock(state) {
  const c = calendar(state.minute);
  state.day = c.day;
  state.clock = `${MOONS[c.moon % 12].split(' ')[0]} ${c.dayOfMoon} · ${pad(c.hour)}:${pad(c.min)}`;
}

/** Cash plus what the buildings would fetch plus the stores at the board price. */
export function netWorth(state) {
  let worth = state.cash;
  for (const b of state.buildings) worth += b.spent * 0.6 * (0.5 + 0.5 * b.condition);
  for (const g of STOCKED) worth += state.stock[g] * state.market.board[g];
  return Math.round(worth);
}

function notice(state, text, tone, kind = 'event') {
  state.notices.unshift({ text, tone, kind, born: state.minute });
  if (state.notices.length > 6) state.notices.length = 6;
}

function onHour(state, hour) {
  newHour(state);
  runWorks(state, state.clock);
  const income = incomeOf(state.ledger.today);
  const last = state.hourly.length ? state.hourly[state.hourly.length - 1] : null;
  state.hourly.push({ t: state.minute, h: state.water, income: last && last.day === state.day ? income - last.cum : income, cum: income, day: state.day, cash: state.cash });
  if (state.hourly.length > 72) state.hourly.shift();
  if (hour === 12) checkout(state);
  if (hour === 18) {
    const sold = exportSurplus(state.market, state.stock);
    let total = 0;
    for (const s of sold) total += s.marks;
    if (total > 0) {
      state.cash += total;
      book(state.ledger, 'exports', total);
      journal(state.ledger, state.clock, `Exchange cog took ${sold.map((s) => `${s.units} ${GOODS[s.good].short.toLowerCase()}`).join(', ')}`, total);
    }
  }
}

function endOfDay(state) {
  const day = state.day;
  const wages = wageBill(state, state.byUid);
  let upkeep = 0;
  for (const b of state.buildings) upkeep += upkeepOf(b.type, b.level);
  upkeep = Math.round(upkeep * factorOn(state.almanac, day, 'upkeep'));
  state.cash -= wages + upkeep;
  book(state.ledger, 'wages', wages);
  book(state.ledger, 'upkeep', upkeep);
  for (const h of state.hands) h.days += 1;
  const hw = dayHighWater(day, state.surgeOf);
  const t = state.ledger.today;
  const net = profitOf(t);
  journal(state.ledger, state.clock, `Day closed: takings ${Math.round(incomeOf(t))}, wages ${wages}, upkeep ${upkeep}`, Math.round(net));
  for (const b of state.buildings) {
    b.earnedYesterday = t.byBuilding[b.uid] ?? 0;
    b.madeToday = 0;
  }
  closeDay(state.ledger, { day, cash: state.cash, worth: netWorth(state), hw: hw.height, renown: state.renown });
  state.finedToday = {};
  state.capNoted = {};
  if ((day + 1) % MOON_DAYS === 0) endOfMoon(state, day);
}

function endOfMoon(state, day) {
  const moon = Math.floor(day / MOON_DAYS);
  let built = 0;
  for (const b of state.buildings) built += b.spent;
  const dues = Math.round(built * ECONOMY.dues);
  state.cash -= dues;
  book(state.ledger, 'dues', dues);
  const m = state.ledger.moon;
  const days = state.ledger.days.slice(-MOON_DAYS);
  const kingDays = days.filter((d) => d.hw > 5.2).length;
  const floodDays = days.filter((d) => d.flood > 0).length;
  const unstilted = state.buildings.filter((b) => BUILDINGS[b.type].kind === 'dry' && !b.stilts && b.row <= 3).length;
  const worth = netWorth(state);
  const report = {
    moon,
    name: MOONS[moon % 12],
    income: incomeOf(m),
    running: runningCostOf(m),
    profit: profitOf(m),
    capital: m.build,
    cash: state.cash,
    worth,
    renown: state.renown,
    days,
    kingDays,
    floodDays,
    unstilted,
    buildings: state.buildings.map((b) => ({ uid: b.uid, type: b.type, row: b.row, col: b.col, level: b.level, earned: m.byBuilding[b.uid] ?? 0 })),
  };
  closeMoon(state.ledger, report);
  notice(state, `${MOONS[moon % 12]} closed: profit ${Math.round(report.profit)} mk`, report.profit >= 0 ? 'good' : 'bad', 'moon');
  state.pendingReport = state.ledger.moons.length - 1;
  if (moon + 1 === CHARTER_MOONS && state.charter === 'open') state.charter = worth >= CHARTER_GOAL ? 'won' : 'lost';
}

function dawn(state) {
  const day = state.day;
  const printed = almanacDawn(state.almanac, state.rng, day);
  if (printed) {
    const when = printed.start === day ? 'today' : `in ${printed.start - day} days`;
    notice(state, `Almanac: ${printed.title} ${when}`, printed.tone);
    journal(state.ledger, state.clock, `Almanac prints: ${printed.title}, ${when}`);
  }
  for (const e of activeOn(state.almanac, day)) {
    if (e.fired) continue;
    e.fired = true;
    notice(state, `${e.title}: ${e.text}`, e.tone);
    if (e.fx.cash) {
      state.cash += e.fx.cash;
      book(state.ledger, 'windfall', e.fx.cash);
      journal(state.ledger, state.clock, e.title, e.fx.cash);
    }
  }
  postBoard(state.market, state.almanac, day, state.rng);
  // Renown drifts back toward the coast's opinion of an ordinary market; an overdraft costs 1 % a day.
  state.renown += (30 - state.renown) * 0.04;
  if (state.cash < 0) {
    const interest = Math.ceil(-state.cash * 0.01);
    state.cash -= interest;
    book(state.ledger, 'fines', interest);
    journal(state.ledger, state.clock, 'Overdraft interest to the Harbour Bank', -interest);
  }
  refillBoard(state, state.rng);
  if (state.applicants.length > 0 && state.rng.chance(0.5)) {
    state.applicants.shift();
    refillBoard(state, state.rng);
  }
}

/** Run the world forward by `minutes` of game time, in fixed steps. */
export function advance(state, minutes) {
  let left = minutes;
  while (left > 0) {
    const step = Math.min(STEP_MINUTES, left);
    left -= step;
    const before = state.minute;
    state.minute += step;
    const crossedHour = Math.floor(state.minute / 60) > Math.floor(before / 60);
    const crossedDay = Math.floor(state.minute / DAY_MINUTES) > Math.floor(before / DAY_MINUTES);
    if (crossedDay) {
      endOfDay(state);
      setClock(state);
      dawn(state);
    }
    setClock(state);
    state.water = tideHeight(state.minute, state.surgeOf);
    // Counters open and shut with the water by the minute; the damage is booked each hour in the works.
    for (const b of state.buildings) b.water = waterState(b, state.water);
    arrive(state, state.rng, step);
    walk(state, state.rng, step);
    if (crossedHour) onHour(state, Math.floor((state.minute % DAY_MINUTES) / 60));
  }
}
