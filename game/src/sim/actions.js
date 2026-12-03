// What the player can do: build, upgrade, raise on stilts, demolish, hire and dismiss hands, and turn a
// ware's price dial. Each returns { ok, msg }; a refusal says why, and the world is untouched.

import { ROWS } from '../config.js';
import { BUILDINGS, SALVAGE } from '../data/buildings.js';
import { GOODS, WARES } from '../data/goods.js';
import { book, journal } from './ledger.js';
import { nudgeDial } from './market.js';
import { buildCost, buildingAt, rowAllowed, stiltsCost, upgradeCost } from './plot.js';
import { dismiss, handsAt, hire } from './staff.js';

function spend(state, amount, uid, text) {
  state.cash -= amount;
  book(state.ledger, 'build', amount, uid);
  journal(state.ledger, state.clock, text, -amount);
}

export function build(state, rng, type, row, col) {
  const spec = BUILDINGS[type];
  if (!spec) return { ok: false, msg: 'Unknown building' };
  if (buildingAt(state, row, col)) return { ok: false, msg: 'That slot is taken' };
  if (!rowAllowed(type, row)) {
    const [lo, hi] = spec.rows;
    return { ok: false, msg: `${spec.name} goes on ${ROWS[lo].name}${hi > lo ? ` to ${ROWS[hi].name}` : ''}` };
  }
  const cost = buildCost(type, row);
  if (state.cash < cost) return { ok: false, msg: `Need ${cost} mk` };
  const b = {
    uid: state.nextUid++,
    type,
    row,
    col,
    rowName: ROWS[row].name,
    level: 1,
    stilts: false,
    condition: 1,
    store: 0,
    spent: cost,
    served: 0,
    rooms: 0,
    water: 'dry',
    working: false,
    built: state.day,
  };
  state.buildings.push(b);
  state.byUid.set(b.uid, b);
  state.grid[row][col] = b.uid;
  spend(state, cost, b.uid, `Built ${spec.name} on the ${ROWS[row].name}`);
  hire(state, rng, b);
  return { ok: true, msg: `${spec.name} built · ${cost} mk`, building: b };
}

export function upgrade(state, uid) {
  const b = state.byUid.get(uid);
  const cost = b ? upgradeCost(b) : null;
  if (!b || cost === null) return { ok: false, msg: 'Already at the top level' };
  if (state.cash < cost) return { ok: false, msg: `Need ${cost} mk` };
  b.level += 1;
  b.spent += cost;
  spend(state, cost, uid, `${BUILDINGS[b.type].name} to level ${b.level}`);
  return { ok: true, msg: `${BUILDINGS[b.type].name} level ${b.level} · ${cost} mk` };
}

export function raiseStilts(state, uid) {
  const b = state.byUid.get(uid);
  const cost = b ? stiltsCost(b) : null;
  if (!b || cost === null) return { ok: false, msg: 'No stilts for this one' };
  if (state.cash < cost) return { ok: false, msg: `Need ${cost} mk` };
  b.stilts = true;
  b.spent += cost;
  spend(state, cost, uid, `${BUILDINGS[b.type].name} raised on stilts`);
  return { ok: true, msg: `Stilts: floor +1.2 m · ${cost} mk` };
}

export function demolish(state, uid) {
  const b = state.byUid.get(uid);
  if (!b) return { ok: false, msg: 'Nothing there' };
  const refund = Math.round(b.spent * SALVAGE * b.condition);
  state.cash += refund;
  for (const h of handsAt(state, b)) h.building = null;
  state.hands = state.hands.filter((h) => h.building !== null);
  state.buildings = state.buildings.filter((x) => x !== b);
  state.byUid.delete(uid);
  state.grid[b.row][b.col] = 0;
  journal(state.ledger, state.clock, `${BUILDINGS[b.type].name} pulled down, salvage`, refund);
  return { ok: true, msg: `Salvaged ${refund} mk` };
}

export function hireHand(state, rng, uid) {
  const b = state.byUid.get(uid);
  if (!b) return { ok: false, msg: 'Nothing there' };
  const hand = hire(state, rng, b);
  if (!hand) return { ok: false, msg: 'Crew is full' };
  journal(state.ledger, state.clock, `Hired ${hand.name} (${hand.trait}) at the ${BUILDINGS[b.type].name}`);
  return { ok: true, msg: `Hired ${hand.name}` };
}

export function dismissHand(state, uid) {
  const b = state.byUid.get(uid);
  if (!b) return { ok: false, msg: 'Nothing there' };
  const hand = dismiss(state, b);
  if (!hand) return { ok: false, msg: 'No one to let go' };
  journal(state.ledger, state.clock, `${hand.name} let go from the ${BUILDINGS[b.type].name}`);
  return { ok: true, msg: `${hand.name} let go` };
}

/** Raise or lower how much of a good the stores keep back from the 18:00 Exchange, in fives. */
export function setReserve(state, good, direction) {
  if (state.market.reserve[good] === undefined) return { ok: false, msg: 'Unknown good' };
  state.market.reserve[good] = Math.max(0, Math.min(200, state.market.reserve[good] + direction * 5));
  return { ok: true, msg: `Keep ${state.market.reserve[good]} ${GOODS[good].short.toLowerCase()} from the Exchange` };
}

export function turnDial(state, ware, direction) {
  if (!WARES[ware]) return { ok: false, msg: 'Unknown ware' };
  nudgeDial(state.market, ware, direction);
  return { ok: true, msg: `${WARES[ware].name} at ${Math.round(state.market.dial[ware] * 100)} %` };
}
