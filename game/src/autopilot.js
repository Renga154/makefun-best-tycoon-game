// The harbour-master autopilot: a steady player who works down a build plan as the cash allows, raises
// counters on stilts once the spring tides start biting, fills crews and nudges prices. It plays the
// title screen's attract mode and stages the screenshot scenes, using only the actions a player has.

import { BUILDINGS } from './data/buildings.js';
import { build, hireHand, raiseStilts, turnDial, upgrade } from './sim/actions.js';
import { buildCost, buildingAt, stiltsCost, upgradeCost } from './sim/plot.js';
import { handsAt } from './sim/staff.js';

/** The plan: [type, row, col] in the order a careful harbour-master would build. */
export const PLAN = [
  ['stall', 2, 3], ['net', 1, 1], ['net', 2, 0], ['stall', 3, 3], ['pan', 0, 6], ['bed', 0, 2],
  ['bar', 3, 4], ['stall', 1, 4], ['bed', 1, 2], ['ice', 4, 2], ['smoke', 4, 5], ['pier', 1, 7],
  ['chowder', 3, 5], ['bar', 2, 4], ['net', 3, 0], ['pan', 1, 6], ['chowder', 4, 3], ['stall', 4, 4],
  ['inn', 5, 3], ['bar', 4, 6], ['light', 5, 0], ['pier', 2, 7], ['chowder', 2, 5], ['bed', 0, 3],
  ['stall', 5, 5], ['inn', 5, 6], ['smoke', 3, 6], ['ice', 5, 1], ['net', 0, 0], ['pan', 0, 7],
  ['stall', 3, 2], ['bar', 4, 7], ['stall', 2, 2], ['chowder', 5, 4], ['smoke', 2, 6], ['bar', 5, 2],
  ['stall', 4, 1], ['net', 1, 0], ['bar', 3, 7], ['pan', 0, 5], ['bed', 0, 4], ['stall', 3, 1],
];

/** Keep this much cash in hand for wages before spending on anything. */
function buffer(state) {
  return 250 + state.hands.length * 34 + state.buildings.length * 18;
}

/**
 * One decision: the next useful action the plan affords, done. `limit` caps how far down the plan to
 * build (a scene can stop the town at a size). Returns the action's message or null.
 */
export function autopilotStep(state, limit = PLAN.length) {
  const rng = state.rng;
  const spare = state.cash - buffer(state);
  for (let i = 0; i < Math.min(limit, PLAN.length); i += 1) {
    const [type, row, col] = PLAN[i];
    if (buildingAt(state, row, col)) continue;
    if (spare >= buildCost(type, row)) return build(state, rng, type, row, col).msg;
    return null;
  }
  // The plan is built: stilts for low dry trades, then crews, then levels.
  for (const b of state.buildings) {
    const cost = stiltsCost(b);
    if (cost !== null && b.row <= 3 && spare >= cost) return raiseStilts(state, b.uid).msg;
  }
  for (const b of state.buildings) {
    if (handsAt(state, b).length < BUILDINGS[b.type].hands && spare > 200) return hireHand(state, rng, b.uid).msg;
  }
  let cheapest = null;
  for (const b of state.buildings) {
    const cost = upgradeCost(b);
    if (cost !== null && (cheapest === null || cost < cheapest.cost)) cheapest = { b, cost };
  }
  if (cheapest && spare >= cheapest.cost) return upgrade(state, cheapest.b.uid).msg;
  return null;
}

/** Early on, hire a second hand wherever there is room once cash allows; then set a few dials. */
export function autopilotTune(state) {
  if (state.market.dial.chowder < 1.1 && state.renown > 45) turnDial(state, 'chowder', 1);
  if (state.market.dial.bed < 1.2 && state.renown > 50) turnDial(state, 'bed', 1);
}
