// Where things are on screen: each terrace's front edge, each slot's rectangle, and the one mapping that
// makes the tide visible, water height in metres to a screen y. The terraces step up toward the top of
// the screen, so the waterline is a single horizontal line, and everything below it is under the sea.

import { COLUMNS, ROWS, TERRACE } from '../config.js';

const STEP = TERRACE.depth + TERRACE.wall;
/** A terrace's surface rises this much from its front edge to its back. */
export const SLOPE = 0.5;
/** Height of the lane in front of the buildings, where walkers stroll. */
export const LANE = 20;

/** Screen y of a terrace's front edge. */
export function frontY(row) {
  return TERRACE.frontA - row * STEP;
}

/** Screen y of a terrace's back edge (the foot of the next riser wall). */
export function backY(row) {
  return frontY(row) - TERRACE.depth;
}

/** Screen x of a slot's left edge. */
export function slotX(col) {
  return TERRACE.left + col * TERRACE.slotW;
}

/** Screen x of a walker or pop at x slot units (slot centres are col + 0.5). */
export function unitX(x) {
  return TERRACE.left + x * TERRACE.slotW;
}

/** The ground line a building stands on, and the lane line walkers walk. */
export function baseY(row) {
  return frontY(row) - LANE;
}
export function laneY(row) {
  return frontY(row) - 7;
}

/** Knots of the height-to-y mapping: each terrace front, its back (floor + slope), then the riser. */
const KNOTS = (() => {
  const knots = [[-1.2, 652]];
  for (let r = 0; r < ROWS.length; r += 1) {
    knots.push([ROWS[r].floor, frontY(r)]);
    knots.push([ROWS[r].floor + SLOPE, backY(r)]);
  }
  knots.push([9, 52]);
  return knots;
})();

/** Screen y of the water surface at a height in metres. */
export function waterY(height) {
  if (height <= KNOTS[0][0]) return KNOTS[0][1];
  for (let i = 1; i < KNOTS.length; i += 1) {
    const [h1, y1] = KNOTS[i];
    if (height <= h1) {
      const [h0, y0] = KNOTS[i - 1];
      return y0 + ((height - h0) / (h1 - h0)) * (y1 - y0);
    }
  }
  return KNOTS[KNOTS.length - 1][1];
}

/** The slot under a point, as { row, col }, or null. Front terraces win where tall buildings overlap. */
export function slotAt(px, py) {
  const col = Math.floor((px - TERRACE.left) / TERRACE.slotW);
  if (col < 0 || col >= COLUMNS) return null;
  for (let row = 0; row < ROWS.length; row += 1) {
    if (py <= frontY(row) && py >= backY(row) - 6) return { row, col };
  }
  return null;
}
