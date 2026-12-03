// The screenshot scenes behind ?shot=. Each plays a real charter forward from its seed with the
// autopilot (the same actions a player has) and stops at a chosen moment, so every frame is the game's
// own simulation, and the same seed always gives the same frame.
//   title  — the title card over the attract-mode town, day 6 of the first moon
//   cover  — the second moon at its peak: rising spring tide, crowd on the steps, a Chowder House inspected
//   crisis — a King Tide at high water: low quays swamped, the almanac in red, the Hands roster open
//   ledger — the Moon Ledger at the end of the second moon

import { PLAN, autopilotStep, autopilotTune } from './autopilot.js';
import { rowAllowed } from './sim/plot.js';
import { scheduleEvent } from './sim/almanac.js';
import { tideHeight } from './sim/tide.js';
import { advance, createState } from './sim/world.js';
import { createUi } from './ui/commands.js';

/** Play hour by hour with the autopilot until the absolute minute `until`. */
function playUntil(state, until, limit) {
  while (state.minute + 60 <= until) {
    for (let i = 0; i < 4; i += 1) autopilotStep(state, limit);
    autopilotTune(state);
    advance(state, 60);
  }
  advance(state, Math.max(0, Math.floor((until - state.minute) / 2) * 2));
}

/** The minute within [from, to) hours of `day` when the water is highest. */
function highestBetween(state, day, from, to) {
  let best = day * 1440 + from * 60;
  let bestH = -Infinity;
  for (let m = day * 1440 + from * 60; m < day * 1440 + to * 60; m += 10) {
    const h = tideHeight(m, state.surgeOf);
    if (h > bestH) {
      bestH = h;
      best = m;
    }
  }
  return best;
}

/** The minute within [from, to) hours of `day` when the rising water is nearest `target` metres. */
function risingThrough(state, day, from, to, target) {
  let best = day * 1440 + from * 60;
  let gap = Infinity;
  for (let m = day * 1440 + from * 60; m < day * 1440 + to * 60; m += 10) {
    const h = tideHeight(m, state.surgeOf);
    if (tideHeight(m + 10, state.surgeOf) > h && Math.abs(h - target) < gap) {
      gap = Math.abs(h - target);
      best = m;
    }
  }
  return best;
}

const FULL = PLAN.length;

/** The first empty plot on the given rows (in that order) where a type may stand. */
function firstFreeSlot(state, rows, type) {
  for (const row of rows) {
    if (!rowAllowed(type, row)) continue;
    for (const col of [5, 6, 7, 4, 3, 2, 1, 0]) if (!state.grid[row][col]) return { row, col };
  }
  return null;
}

export function stageShot(name, seed) {
  const ui = createUi();
  ui.screen = 'play';
  ui.speed = 1;
  let state;
  if (name === 'title') {
    state = createState(seed + 101);
    playUntil(state, 5 * 1440 + 10 * 60, 9);
    ui.screen = 'title';
  } else if (name === 'crisis') {
    state = createState(seed);
    playUntil(state, 90 * 1440 + 60, FULL);
    scheduleEvent(state.almanac, state.rng, 'king', 94, 90);
    const peak = highestBetween(state, 94, 15, 19);
    playUntil(state, peak - 20, FULL);
    ui.tab = 'hands';
  } else if (name === 'ledger') {
    state = createState(seed);
    playUntil(state, 140 * 1440 + 30, FULL);
    ui.screen = 'report';
    ui.report = state.ledger.moons[state.ledger.moons.length - 1];
  } else {
    // Mid-empire, in build mode: an Oyster Bar chosen, every plot it may take lit with its price and
    // its dry hours for the coming week, and the ghost of the bar over one of them.
    state = createState(seed);
    const day = 106;
    playUntil(state, day * 1440 - 600, FULL);
    playUntil(state, risingThrough(state, day, 9, 16, 2.3), FULL);
    ui.tab = 'build';
    ui.tool = 'bar';
    ui.hover = firstFreeSlot(state, [5, 4, 3], 'bar');
  }
  state.pendingReport = null;
  return { state, ui, t: 12.4 };
}
