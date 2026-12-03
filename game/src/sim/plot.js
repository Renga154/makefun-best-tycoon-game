// The plot: six terraces of eight slots, and the buildings on them. Answers where a building's floor is,
// whether the water has it, and what land costs where.

import { COLUMNS, ECONOMY, ROWS, STILTS_LIFT, SWAMP_DEPTH, WET_DEPTH } from '../config.js';
import { BUILDINGS, MAX_LEVEL, STILTS_COST, UPGRADE_FACTOR } from '../data/buildings.js';

/** An empty grid: grid[row][col] holds a building's uid or 0. */
export function createGrid() {
  return ROWS.map(() => new Array(COLUMNS).fill(0));
}

/** The floor height a building stands at, stilts included. */
export function floorOf(building) {
  return ROWS[building.row].floor + (building.stilts ? STILTS_LIFT : 0);
}

/** How deep the water stands over a building's floor (negative when dry). */
export function depthAt(building, height) {
  return height - floorOf(building);
}

/** Water state of a building: 'dry', 'wet' (dry trade shut) or 'swamped' (damaged). Water-workers are never shut by water. */
export function waterState(building, height) {
  const depth = depthAt(building, height);
  if (depth <= WET_DEPTH) return 'dry';
  if (BUILDINGS[building.type].kind === 'water') return 'wet';
  return depth > SWAMP_DEPTH ? 'swamped' : 'wet';
}

/** Price to build a type on a row. */
export function buildCost(type, row) {
  return Math.round(BUILDINGS[type].cost * ECONOMY.cost * ROWS[row].land);
}

/** Price of the next level, or null at the top level. */
export function upgradeCost(building) {
  if (building.level >= MAX_LEVEL) return null;
  return Math.round(BUILDINGS[building.type].cost * ECONOMY.cost * ROWS[building.row].land * UPGRADE_FACTOR * building.level);
}

/** Price of stilts, or null for water-workers and buildings already raised. */
export function stiltsCost(building) {
  if (building.stilts || BUILDINGS[building.type].kind === 'water') return null;
  return Math.round(STILTS_COST.base + BUILDINGS[building.type].cost * ECONOMY.cost * STILTS_COST.share);
}

/** A building type's upkeep a day at level 1, as charged. */
export function upkeepOf(type, level = 1) {
  return Math.round(BUILDINGS[type].upkeep * ECONOMY.upkeep * (0.6 + 0.4 * level));
}

/** Whether a type may stand on a row. */
export function rowAllowed(type, row) {
  const [lo, hi] = BUILDINGS[type].rows;
  return row >= lo && row <= hi;
}

/** Every building in uid order. */
export function allBuildings(state) {
  return state.buildings;
}

/** The building at a slot, or null. */
export function buildingAt(state, row, col) {
  const uid = state.grid[row]?.[col];
  return uid ? state.byUid.get(uid) ?? null : null;
}

/** Count of buildings of a type. */
export function countOf(state, type) {
  let n = 0;
  for (const b of state.buildings) if (b.type === type) n += 1;
  return n;
}

/** Sum of levels of a type (the Ice House and Lighthouse effects stack by level). */
export function levelsOf(state, type) {
  let n = 0;
  for (const b of state.buildings) if (b.type === type) n += b.level;
  return n;
}
