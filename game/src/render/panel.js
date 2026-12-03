// The right-hand panel: four tabs (Build, Market, Hands, Ledger) over a lower card that inspects the
// selected building, or, with nothing selected, prints the Harbour Almanac: the next seven high waters
// and the events ahead. Every button registers a hit box for the input handler.

import { LAYOUT, ROWS, SWAMP_DEPTH, WET_DEPTH } from '../config.js';
import { BUILDINGS, BUILD_ORDER, MAX_LEVEL } from '../data/buildings.js';
import { FOLK, FOLK_IDS } from '../data/folk.js';
import { GOODS, STOCKED, WARES, WARE_IDS } from '../data/goods.js';
import { upcomingAfter, activeOn } from '../sim/almanac.js';
import { adviceFor } from '../sim/advisor.js';
import { COST_LINES, incomeOf, profitOf } from '../sim/ledger.js';
import { askPrice, fairPrice } from '../sim/market.js';
import { buildCost, floorOf, stiltsCost, upgradeCost, upkeepOf } from '../sim/plot.js';
import { crewFactor, handsAt, wageBill, wageOf } from '../sim/staff.js';
import { dayHighWater } from '../sim/tide.js';
import { calendar } from '../sim/world.js';
import { drawBuildingIcon } from './buildings.js';
import { INK, box, goodIcon, marks, signed, sparkline, text } from './draw.js';

const P = LAYOUT.panel;
const TABS = [['build', 'BUILD'], ['market', 'MARKET'], ['hands', 'HANDS'], ['ledger', 'LEDGER']];
const CONTENT_Y = P.y + 36;
const LOWER_Y = 474;
const LOWER_H = 244;

function button(ctx, ui, x, y, w, h, label, hit, { on = false, enabled = true, colour = null } = {}) {
  ctx.fillStyle = on ? INK.gold : enabled ? colour ?? '#2a3a55' : '#1d2738';
  ctx.fillRect(x, y, w, h);
  text(ctx, label, x + w / 2, y + h / 2 + 4, { size: 11, align: 'center', colour: on ? '#1b2230' : enabled ? INK.text : INK.faint, weight: 800 });
  if (enabled) ui.hits.push({ x, y, w, h, ...hit });
}

function rowSpan(type) {
  const [lo, hi] = BUILDINGS[type].rows;
  return lo === hi ? ROWS[lo].key : `${ROWS[lo].key}–${ROWS[hi].key}`;
}

function drawBuildTab(ctx, state, ui) {
  const x = P.x + 10;
  let y = CONTENT_Y + 4;
  text(ctx, 'BUILDING', x + 44, y + 8, { size: 9, colour: INK.faint, weight: 800 });
  text(ctx, 'COST', x + 222, y + 8, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  text(ctx, 'UPKEEP', x + 276, y + 8, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  text(ctx, 'TERRACES', x + 330, y + 8, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  y += 14;
  BUILD_ORDER.forEach((type, i) => {
    const spec = BUILDINGS[type];
    const on = ui.tool === type;
    const cheapest = Math.min(...[spec.rows[0], spec.rows[1]].map((r) => buildCost(type, r)));
    const afford = state.cash >= cheapest;
    ctx.fillStyle = on ? 'rgba(240,195,90,0.22)' : i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, P.w - 20, 30);
    if (on) {
      ctx.strokeStyle = INK.gold;
      ctx.strokeRect(x + 0.5, y + 0.5, P.w - 21, 29);
    }
    drawBuildingIcon(ctx, type, x + 20, y + 15, 30);
    text(ctx, spec.name, x + 44, y + 13, { size: 12.5, weight: 800, colour: afford ? INK.text : INK.dim });
    text(ctx, spec.kind === 'water' ? 'WATER-WORKER' : 'DRY TRADE', x + 44, y + 25, { size: 8.5, weight: 800, colour: spec.kind === 'water' ? INK.brine : '#d9b98a' });
    text(ctx, `${marks(cheapest)}`, x + 222, y + 19, { size: 13, weight: 800, align: 'right', colour: afford ? INK.gold : INK.bad });
    text(ctx, `${upkeepOf(type)}/d`, x + 276, y + 19, { size: 11, align: 'right', colour: INK.dim });
    text(ctx, rowSpan(type), x + 330, y + 19, { size: 11, align: 'right', colour: INK.dim, weight: 700 });
    text(ctx, i < 9 ? String(i + 1) : i === 9 ? '0' : '-', x + 378, y + 19, { size: 10, align: 'right', colour: INK.faint, weight: 800 });
    ui.hits.push({ x, y, w: P.w - 20, h: 30, act: 'tool', value: type });
    y += 31;
  });
  if (ui.tool) text(ctx, BUILDINGS[ui.tool].blurb, x, y + 12, { size: 10.5, colour: INK.dim });
  else {
    const advice = adviceFor(state);
    text(ctx, 'HARBOUR MASTER', x, y + 12, { size: 9, colour: INK.gold, weight: 800 });
    ctx.font = '600 10.5px "Trebuchet MS", sans-serif';
    const fits = ctx.measureText(advice).width < P.w - 110;
    text(ctx, fits ? advice : `${advice.slice(0, 66)}…`, x + 92, y + 12, { size: 10.5, colour: INK.text });
  }
}

function drawMarketTab(ctx, state, ui) {
  const x = P.x + 10;
  let y = CONTENT_Y + 4;
  text(ctx, 'COUNTER PRICES', x, y + 9, { size: 10, colour: INK.faint, weight: 800 });
  text(ctx, 'FAIR', x + 168, y + 9, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  text(ctx, 'ASK', x + 210, y + 9, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  text(ctx, 'SOLD', x + 382, y + 9, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  y += 16;
  for (const ware of WARE_IDS) {
    const dial = state.market.dial[ware];
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, P.w - 20, 28);
    goodIcon(ctx, ware, x + 13, y + 14, 16);
    text(ctx, WARES[ware].name, x + 28, y + 18, { size: 12, weight: 800 });
    text(ctx, `${fairPrice(state.market, ware).toFixed(1)}`, x + 168, y + 18, { size: 11, align: 'right', colour: INK.dim });
    text(ctx, `${askPrice(state.market, ware)} mk`, x + 210, y + 18, { size: 12.5, align: 'right', weight: 800, colour: INK.gold });
    button(ctx, ui, x + 220, y + 4, 22, 20, '−', { act: 'dial', ware, dir: -1 });
    const pct = Math.round(dial * 100);
    text(ctx, `${pct}%`, x + 268, y + 18, { size: 12, align: 'center', weight: 800, colour: dial > 1.25 ? INK.bad : dial < 0.95 ? INK.good : INK.text });
    button(ctx, ui, x + 294, y + 4, 22, 20, '+', { act: 'dial', ware, dir: 1 });
    text(ctx, `${state.ledger.today.units[ware]}`, x + 382, y + 18, { size: 12, align: 'right', weight: 700 });
    y += 30;
  }
  y += 6;
  text(ctx, 'EXCHANGE BOARD · cog buys surplus over reserve at 18:00', x, y + 9, { size: 10, colour: INK.faint, weight: 800 });
  y += 16;
  for (const g of STOCKED) {
    const hist = state.market.history[g];
    const prev = hist.length > 1 ? hist[hist.length - 2] : hist[hist.length - 1];
    const now = state.market.board[g];
    goodIcon(ctx, g, x + 11, y + 12, 14);
    text(ctx, GOODS[g].short, x + 24, y + 16, { size: 11.5, weight: 700 });
    text(ctx, `${now.toFixed(2)}`, x + 118, y + 16, { size: 12, weight: 800, align: 'right', colour: now >= prev ? INK.good : INK.bad });
    text(ctx, now >= prev ? '▲' : '▼', x + 130, y + 16, { size: 9, colour: now >= prev ? INK.good : INK.bad });
    sparkline(ctx, hist.slice(-28), x + 144, y + 3, 150, 18, GOODS[g].colour);
    button(ctx, ui, x + 300, y + 3, 18, 18, '−', { act: 'reserve', good: g, dir: -1 });
    text(ctx, `keep ${state.market.reserve[g]}`, x + 346, y + 16, { size: 10, align: 'center', colour: INK.dim });
    button(ctx, ui, x + 370, y + 3, 18, 18, '+', { act: 'reserve', good: g, dir: 1 });
    y += 24;
  }
  y += 6;
  text(ctx, 'ARRIVALS / HOUR · who lands on the tideline now', x, y + 9, { size: 10, colour: INK.faint, weight: 800 });
  y += 16;
  const rates = state.lastRates;
  const top = Math.max(10, ...FOLK_IDS.map((f) => rates[f]));
  for (const f of FOLK_IDS) {
    text(ctx, FOLK[f].name, x, y + 11, { size: 11, weight: 700 });
    ctx.fillStyle = '#2d3c55';
    ctx.fillRect(x + 84, y + 3, 220, 9);
    ctx.fillStyle = FOLK[f].colour;
    ctx.fillRect(x + 84, y + 3, (220 * rates[f]) / top, 9);
    text(ctx, rates[f].toFixed(1), x + 336, y + 11, { size: 11, align: 'right', weight: 800 });
    text(ctx, FOLK[f].when, x + 388, y + 11, { size: 9, align: 'right', colour: INK.faint, weight: 700 });
    y += 15;
  }
}

function drawHandsTab(ctx, state, ui) {
  const x = P.x + 10;
  let y = CONTENT_Y + 4;
  const bill = wageBill(state, state.byUid);
  text(ctx, `HANDS ${state.hands.length} · wages ${marks(bill)} mk tonight`, x, y + 9, { size: 10, colour: INK.faint, weight: 800 });
  y += 16;
  const list = [...state.hands].sort((a, b) => b.skill - a.skill).slice(0, 11);
  for (const h of list) {
    const b = state.byUid.get(h.building);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, P.w - 20, 19);
    text(ctx, h.name, x + 4, y + 14, { size: 11.5, weight: 800 });
    text(ctx, h.trait, x + 112, y + 14, { size: 10, colour: INK.dim });
    ctx.fillStyle = '#2d3c55';
    ctx.fillRect(x + 168, y + 7, 46, 6);
    ctx.fillStyle = INK.good;
    ctx.fillRect(x + 168, y + 7, Math.min(46, 46 * (h.skill / 1.4)), 6);
    text(ctx, b ? `${BUILDINGS[b.type].name} ${ROWS[b.row].key}${b.col + 1}` : '-', x + 222, y + 14, { size: 10, colour: INK.text });
    text(ctx, b ? `${wageOf(h, b.type)} mk` : '', x + 386, y + 14, { size: 10.5, align: 'right', colour: INK.gold, weight: 800 });
    y += 21;
  }
  if (state.hands.length > list.length) text(ctx, `… and ${state.hands.length - list.length} more on the roster`, x + 4, y + 11, { size: 10, colour: INK.dim });
  y = Math.max(y + 34, CONTENT_Y + 296);
  text(ctx, 'HIRING BOARD · select a building, then Hire', x, y, { size: 10, colour: INK.faint, weight: 800 });
  y += 6;
  for (const a of state.applicants) {
    text(ctx, `${a.name}`, x + 4, y + 14, { size: 11, weight: 700 });
    text(ctx, `${a.trait} · skill ${a.skill.toFixed(2)} · wage ×${a.wageFactor.toFixed(2)}`, x + 128, y + 14, { size: 10, colour: INK.dim });
    y += 17;
  }
}

function drawLedgerTab(ctx, state, ui) {
  const x = P.x + 10;
  let y = CONTENT_Y + 4;
  const t = state.ledger.today;
  const m = state.ledger.moon;
  text(ctx, 'LINE', x, y + 9, { size: 9, colour: INK.faint, weight: 800 });
  text(ctx, 'TODAY', x + 250, y + 9, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  text(ctx, 'THIS MOON', x + 384, y + 9, { size: 9, colour: INK.faint, weight: 800, align: 'right' });
  y += 14;
  const rows = [];
  for (const w of WARE_IDS) rows.push([`${WARES[w].name} sales`, t.sales[w], m.sales[w], 1]);
  rows.push(['Exchange exports', t.exports, m.exports, 1]);
  rows.push(['Windfalls', t.windfall, m.windfall, 1]);
  const names = { wages: 'Wages', upkeep: 'Upkeep', dues: 'Harbour dues', flood: 'Flood repairs', spoil: 'Spoilage (stock)', build: 'Building (capital)', fines: 'Fines & interest' };
  for (const line of COST_LINES) rows.push([names[line], t[line], m[line], -1]);
  for (const [label, a, b, sign] of rows) {
    text(ctx, label, x + 4, y + 11, { size: 11, colour: sign > 0 ? INK.text : '#d9c7b8' });
    text(ctx, a ? (sign > 0 ? '+' : '-') + marks(a) : '·', x + 250, y + 11, { size: 11, align: 'right', weight: 700, colour: sign > 0 ? INK.good : INK.bad });
    text(ctx, b ? (sign > 0 ? '+' : '-') + marks(b) : '·', x + 384, y + 11, { size: 11, align: 'right', weight: 700, colour: sign > 0 ? INK.good : INK.bad });
    y += 15;
  }
  ctx.fillStyle = INK.gold;
  ctx.fillRect(x, y + 1, P.w - 20, 1);
  text(ctx, 'Profit', x + 4, y + 15, { size: 12, weight: 800 });
  text(ctx, signed(profitOf(t)), x + 250, y + 15, { size: 12, align: 'right', weight: 800, colour: profitOf(t) >= 0 ? INK.good : INK.bad });
  text(ctx, signed(profitOf(m)), x + 384, y + 15, { size: 12, align: 'right', weight: 800, colour: profitOf(m) >= 0 ? INK.good : INK.bad });
  y += 34;
  text(ctx, 'JOURNAL', x, y, { size: 9, colour: INK.faint, weight: 800 });
  y += 4;
  for (const line of state.ledger.lines.slice(0, 5)) {
    text(ctx, line.stamp.split(' · ')[1] ?? '', x + 4, y + 11, { size: 9.5, colour: INK.faint });
    text(ctx, line.text.length > 44 ? `${line.text.slice(0, 43)}…` : line.text, x + 40, y + 11, { size: 10, colour: INK.dim });
    if (line.amount !== null) text(ctx, signed(line.amount), x + 384, y + 11, { size: 10, align: 'right', weight: 800, colour: line.amount >= 0 ? INK.good : INK.bad });
    y += 14;
  }
  void incomeOf;
}

function statusOf(b, water) {
  if (b.water === 'swamped') return ['SWAMPED · losing condition', INK.bad];
  if (b.water === 'wet') return BUILDINGS[b.type].kind === 'water' ? ['AFLOAT · at work', INK.brine] : ['FLOODED · shut', INK.bad];
  if (b.working) return ['WORKING', INK.good];
  const depth = water - floorOf(b);
  if (BUILDINGS[b.type].kind === 'water' && depth < -0.9) return ['HIGH AND DRY · waiting for water', INK.dim];
  return ['OPEN', INK.text];
}

function drawInspector(ctx, state, ui, b) {
  const x = P.x + 10;
  let y = LOWER_Y;
  const spec = BUILDINGS[b.type];
  box(ctx, x - 4, y - 4, P.w - 12, LOWER_H, { fill: '#121a28' });
  drawBuildingIcon(ctx, b.type, x + 22, y + 22, 40);
  text(ctx, spec.name, x + 50, y + 16, { size: 15, weight: 800 });
  text(ctx, `${ROWS[b.row].key}${b.col + 1} · ${ROWS[b.row].name} · level ${b.level}/${MAX_LEVEL}${b.stilts ? ' · on stilts' : ''}`, x + 50, y + 32, { size: 10.5, colour: INK.dim });
  const [status, colour] = statusOf(b, state.water);
  text(ctx, status, x + 50, y + 46, { size: 10.5, weight: 800, colour });
  y += 58;
  const floor = floorOf(b);
  const lines = [
    ['Floor', `${floor.toFixed(1)} m · shuts at ${(floor + WET_DEPTH).toFixed(1)} m${spec.kind === 'dry' ? ` · swamped at ${(floor + SWAMP_DEPTH).toFixed(1)} m` : ''}`],
    ['Crew', `${handsAt(state, b).length}/${spec.hands} · output ${Math.round(crewFactor(state, b) * 100)} %`],
    ['Takings', `today ${marks(state.ledger.today.byBuilding[b.uid] ?? 0)} · moon ${marks(state.ledger.moon.byBuilding[b.uid] ?? 0)} mk`],
    ['Condition', `${Math.round(b.condition * 100)} %${b.type === 'bed' ? ` · ${b.store.toFixed(0)} doz growing` : b.type === 'pan' ? ` · brine ${b.store.toFixed(0)}` : ''}`],
  ];
  for (const [k, v] of lines) {
    text(ctx, k, x, y + 11, { size: 10.5, colour: INK.faint, weight: 800 });
    text(ctx, v, x + 70, y + 11, { size: 10.5 });
    y += 16;
  }
  const crew = handsAt(state, b);
  text(ctx, crew.map((h) => h.name.split(' ')[0]).join(', ') || 'no hands: idle', x + 70, y + 9, { size: 10, colour: INK.dim });
  y += 18;
  const up = upgradeCost(b);
  const st = stiltsCost(b);
  button(ctx, ui, x, y, 120, 26, up === null ? 'TOP LEVEL' : `UPGRADE ${marks(up)}`, { act: 'upgrade', uid: b.uid }, { enabled: up !== null && state.cash >= up });
  button(ctx, ui, x + 126, y, 120, 26, st === null ? (b.stilts ? 'ON STILTS' : 'NO STILTS') : `STILTS ${marks(st)}`, { act: 'stilts', uid: b.uid }, { enabled: st !== null && state.cash >= st });
  button(ctx, ui, x + 252, y, 64, 26, 'HIRE', { act: 'hire', uid: b.uid }, { enabled: crew.length < spec.hands });
  button(ctx, ui, x + 320, y, 64, 26, 'LET GO', { act: 'dismiss', uid: b.uid }, { enabled: crew.length > 0 });
  y += 32;
  button(ctx, ui, x, y, 120, 22, 'DEMOLISH', { act: 'demolish', uid: b.uid }, { colour: '#5a2a2a' });
  text(ctx, 'U upgrade · S stilts · H hire · X demolish', x + 128, y + 15, { size: 9.5, colour: INK.faint });
}

function drawAlmanac(ctx, state) {
  const x = P.x + 10;
  let y = LOWER_Y;
  box(ctx, x - 4, y - 4, P.w - 12, LOWER_H, { fill: '#121a28' });
  text(ctx, 'HARBOUR ALMANAC', x, y + 10, { size: 11, weight: 800, colour: INK.gold });
  text(ctx, 'high water, next 7 days', x + 136, y + 10, { size: 9.5, colour: INK.faint });
  y += 18;
  const days = [];
  for (let d = state.day; d < state.day + 7; d += 1) days.push({ d, hw: dayHighWater(d, state.surgeOf) });
  const colW = (P.w - 24) / 7;
  days.forEach(({ d, hw }, i) => {
    const cx = x + i * colW;
    const c = calendar(d * 1440);
    const barH = Math.max(4, (hw.height / 7) * 56);
    const danger = hw.height > ROWS[4].floor;
    ctx.fillStyle = danger ? 'rgba(239,122,106,0.85)' : 'rgba(127,193,206,0.75)';
    ctx.fillRect(cx + 8, y + 62 - barH, colW - 16, barH);
    text(ctx, `${hw.height.toFixed(1)}`, cx + colW / 2, y + 74, { size: 10.5, align: 'center', weight: 800, colour: danger ? INK.bad : INK.text });
    text(ctx, i === 0 ? 'today' : `d${c.dayOfMoon}`, cx + colW / 2, y + 86, { size: 9, align: 'center', colour: INK.faint });
  });
  y += 96;
  const ahead = [...activeOn(state.almanac, state.day), ...upcomingAfter(state.almanac, state.day)].slice(0, 4);
  if (ahead.length === 0) text(ctx, 'No notices. Calm seas are printed for the week.', x, y + 12, { size: 10.5, colour: INK.dim });
  for (const e of ahead) {
    const when = e.start <= state.day ? 'NOW' : `in ${e.start - state.day}d`;
    const colour = e.tone === 'bad' ? INK.bad : e.tone === 'good' ? INK.good : INK.gold;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y + 2, 3, 26);
    text(ctx, `${e.title}`, x + 10, y + 12, { size: 11.5, weight: 800, colour });
    text(ctx, when, x + 384, y + 12, { size: 10.5, align: 'right', weight: 800, colour });
    text(ctx, e.text.length > 62 ? `${e.text.slice(0, 61)}…` : e.text, x + 10, y + 25, { size: 9.5, colour: INK.dim });
    y += 31;
  }
}

export function drawPanel(ctx, state, ui) {
  ctx.fillStyle = INK.panel;
  ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.fillStyle = INK.line;
  ctx.fillRect(P.x, P.y, 1, P.h);
  const tw = (P.w - 12) / TABS.length;
  TABS.forEach(([id, label], i) => {
    const tx = P.x + 6 + i * tw;
    const on = ui.tab === id;
    ctx.fillStyle = on ? INK.panel2 : 'transparent';
    ctx.fillRect(tx, P.y + 6, tw - 4, 26);
    if (on) {
      ctx.fillStyle = INK.gold;
      ctx.fillRect(tx, P.y + 30, tw - 4, 2);
    }
    text(ctx, label, tx + (tw - 4) / 2, P.y + 24, { size: 12, align: 'center', weight: 800, colour: on ? INK.gold : INK.dim });
    ui.hits.push({ x: tx, y: P.y + 6, w: tw - 4, h: 26, act: 'tab', value: id });
  });
  if (ui.tab === 'build') drawBuildTab(ctx, state, ui);
  else if (ui.tab === 'market') drawMarketTab(ctx, state, ui);
  else if (ui.tab === 'hands') drawHandsTab(ctx, state, ui);
  else drawLedgerTab(ctx, state, ui);
  const b = ui.selected ? state.byUid.get(ui.selected) : null;
  if (b) drawInspector(ctx, state, ui, b);
  else drawAlmanac(ctx, state);
}
