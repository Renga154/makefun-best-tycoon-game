// Headless balance check (dev tool, not part of the game): plays the autopilot through N moons on a seed
// and prints a line a day (cash, worth, takings, costs, tide, crowd) and each Moon Ledger.
// Run: node tools/simcheck.mjs [seed] [moons] [--quiet]

import { createState, advance, netWorth } from '../game/src/sim/world.js';
import { autopilotStep, autopilotTune } from '../game/src/autopilot.js';
import { dayHighWater } from '../game/src/sim/tide.js';

const seed = Number(process.argv[2] ?? 7);
const moons = Number(process.argv[3] ?? 2);
const quiet = process.argv.includes('--quiet');
const state = createState(seed);
let lastDay = -1;
const t0 = Date.now();
while (state.day < moons * 28) {
  for (let i = 0; i < 4; i += 1) autopilotStep(state);
  autopilotTune(state);
  advance(state, 60);
  if (state.day !== lastDay && state.ledger.days.length) {
    lastDay = state.day;
    const d = state.ledger.days[state.ledger.days.length - 1];
    if (!quiet) {
      const sales = Object.entries(d.sales).map(([k, v]) => `${k}:${Math.round(v)}`).join(' ');
      console.log(`day ${String(d.day).padStart(3)} cash ${String(Math.round(d.cash)).padStart(6)} worth ${String(d.worth).padStart(6)} in ${String(Math.round(d.income)).padStart(5)} out ${String(Math.round(d.cost)).padStart(4)} hw ${d.hw.toFixed(2)} cust ${String(d.customers).padStart(4)} bld ${state.buildings.length} hands ${state.hands.length} renown ${state.renown.toFixed(0)} walkers ${state.walkers.length} | ${sales}`);
    }
  }
}
for (const m of state.ledger.moons) {
  console.log(`MOON ${m.name}: income ${Math.round(m.income)} running ${Math.round(m.running)} profit ${Math.round(m.profit)} capital ${Math.round(m.capital)} worth ${m.worth} kingDays ${m.kingDays} turnedAway ${m.book.turnedAway} flood ${Math.round(m.book.flood)} spoil ${Math.round(m.book.spoil)} exports ${Math.round(m.book.exports)}`);
}
console.log('stock', Object.fromEntries(Object.entries(state.stock).map(([k, v]) => [k, Math.round(v)])), 'worth', netWorth(state), 'charter', state.charter, `${Date.now() - t0} ms`);
console.log('events', state.almanac.events.map((e) => `${e.title}@${e.start}`).join(', '));
console.log('hw day0..6', [0, 1, 2, 3, 4, 5, 6, 7, 14].map((d) => dayHighWater(d, state.surgeOf).height.toFixed(2)).join(' '));
