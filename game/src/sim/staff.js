// Hands: the people who work the nets, counters and kilns. Each has a name, a trait, a skill and a daily
// wage; a building's output scales with the skill of the hands it has. The hiring board shows four
// applicants and refills each dawn.

import { ECONOMY } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { FIRST_NAMES, LAST_NAMES, TRAITS } from '../data/names.js';

const BOARD_SIZE = 4;

function makeApplicant(state, rng) {
  const trait = rng.pick(TRAITS);
  const skill = Math.round((0.85 + rng() * 0.3 + trait.skill) * 100) / 100;
  return {
    id: state.nextHandId++,
    name: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`,
    trait: trait.name,
    skill,
    wageFactor: 1 + trait.wage + (skill - 1) * 0.5,
    building: null,
    days: 0,
  };
}

/** Top the hiring board back up to four applicants. */
export function refillBoard(state, rng) {
  while (state.applicants.length < BOARD_SIZE) state.applicants.push(makeApplicant(state, rng));
}

/** A hand's daily wage at a building type. */
export function wageOf(hand, type) {
  return Math.round(BUILDINGS[type].wage * ECONOMY.wage * hand.wageFactor);
}

/** Hands working at a building. */
export function handsAt(state, building) {
  return state.hands.filter((h) => h.building === building.uid);
}

/**
 * Output factor from staffing: 0 with nobody, rising with the skill of the hands present against the
 * building's full crew.
 */
export function crewFactor(state, building) {
  const crew = handsAt(state, building);
  if (crew.length === 0) return 0;
  let skill = 0;
  for (const h of crew) skill += h.skill;
  return 0.3 + 0.7 * Math.min(1.25, skill / BUILDINGS[building.type].hands);
}

/** Hire the best applicant on the board to a building; returns the hand or null when full. */
export function hire(state, rng, building) {
  if (handsAt(state, building).length >= BUILDINGS[building.type].hands) return null;
  refillBoard(state, rng);
  let best = 0;
  for (let i = 1; i < state.applicants.length; i += 1) if (state.applicants[i].skill > state.applicants[best].skill) best = i;
  const hand = state.applicants.splice(best, 1)[0];
  hand.building = building.uid;
  state.hands.push(hand);
  return hand;
}

/** Let the least skilled hand at a building go; returns them or null. */
export function dismiss(state, building) {
  const crew = handsAt(state, building);
  if (crew.length === 0) return null;
  let worst = crew[0];
  for (const h of crew) if (h.skill < worst.skill) worst = h;
  state.hands = state.hands.filter((h) => h !== worst);
  return worst;
}

/** Total wages due tonight. */
export function wageBill(state, buildingsByUid) {
  let sum = 0;
  for (const h of state.hands) {
    const b = buildingsByUid.get(h.building);
    if (b) sum += wageOf(h, b.type);
  }
  return sum;
}
