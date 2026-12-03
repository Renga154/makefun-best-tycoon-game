// The full screens and cards: the title, the Moon Ledger (the profit screen at each moon's end), the
// help card, the almanac notice banner and the action toast.

import { CHARTER_GOAL, CHARTER_MOONS, LAYOUT, VIEW } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { WARES, WARE_IDS } from '../data/goods.js';
import { MOONS } from '../data/names.js';
import { drawBuildingIcon } from './buildings.js';
import { INK, SERIF, box, coin, goodIcon, marks, signed, text } from './draw.js';

/** The title: the logo and the one rule over the live attract-mode town, and the menu. */
export function drawTitle(ctx, ui, t) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const g = ctx.createLinearGradient(0, 0, 640, 0);
  g.addColorStop(0, 'rgba(10,16,28,0.92)');
  g.addColorStop(1, 'rgba(10,16,28,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 900, VIEW.height);
  text(ctx, 'SALTMARK', 70, 190, { font: SERIF(96, 800), colour: INK.gold });
  ctx.fillStyle = INK.gold;
  ctx.fillRect(74, 210, 470, 3);
  text(ctx, 'THE TIDE IS THE HIGH STREET', 74, 246, { size: 22, weight: 800, colour: '#f3ead2' });
  text(ctx, 'Shoppers land wherever the water stops, and every stall below it shuts.', 74, 274, { size: 16, colour: INK.dim, weight: 600 });
  text(ctx, 'A tide-flat trading town on six stone terraces of the Brinewick coast.', 74, 296, { size: 14, colour: INK.faint, weight: 600 });

  const items = [['NEW CHARTER', 'Enter', 'start'], ['HOW THE TIDE TRADES', 'H', 'help']];
  items.forEach(([label, key, act], i) => {
    const y = 336 + i * 58;
    const pulse = i === 0 ? 0.5 + 0.5 * Math.sin(t * 3) : 0;
    box(ctx, 74, y, 330, 46, { fill: i === 0 ? `rgba(240,195,90,${0.85 + pulse * 0.15})` : 'rgba(255,255,255,0.08)', stroke: i === 0 ? null : INK.line, r: 4 });
    text(ctx, label, 94, y + 30, { size: 19, weight: 800, colour: i === 0 ? '#1b2230' : INK.text });
    text(ctx, key, 388, y + 30, { size: 13, weight: 800, align: 'right', colour: i === 0 ? '#5a4a20' : INK.faint });
    ui.hits.push({ x: 74, y, w: 330, h: 46, act });
  });

  // Three small cards: the rule at low water, high water and springs.
  const cards = [
    ['LOW WATER', 'Mud-larks walk the Mudline. Oyster beds are harvested, and salt pans dry.', '#a0805a'],
    ['HIGH WATER', 'Ferries dock at the piers. Rich ferry folk crowd the upper quays.', '#b85b6a'],
    ['SPRING TIDE', 'The street climbs the cliff. Low counters shut, so raise them on stilts.', '#7fc1ce'],
  ];
  cards.forEach(([head, body, colour], i) => {
    const x = 74 + i * 200;
    box(ctx, x, 472, 188, 96, { fill: 'rgba(18,26,40,0.9)', stroke: colour, r: 4 });
    text(ctx, head, x + 12, 494, { size: 13, weight: 800, colour });
    const words = body.split(' ');
    let line = '';
    let ly = 514;
    for (const word of words) {
      if ((line + word).length > 27) {
        text(ctx, line, x + 12, ly, { size: 11.5, colour: INK.text });
        line = '';
        ly += 15;
      }
      line += `${word} `;
    }
    text(ctx, line, x + 12, ly, { size: 11.5, colour: INK.text });
  });
  text(ctx, `Charter: ${marks(CHARTER_GOAL)} mk net worth by the end of the ${MOONS[CHARTER_MOONS - 1]}.`, 74, 600, { size: 14, weight: 800, colour: INK.gold });
  text(ctx, '11 buildings · 4 kinds of customer · 20 almanac events · 12 moons · tides computed, never scripted', 74, 622, { size: 12, colour: INK.dim });
  text(ctx, 'Mouse to build and inspect · 1–0 pick a building · Space pause · Tab next panel · L ledger', 74, 690, { size: 12, colour: INK.faint });
  text(ctx, 'An original game. Every building, wave and walker is drawn in code.', 74, 708, { size: 11, colour: INK.faint });
}

/** The help card: the rule and the keys. */
export function drawHelp(ctx, ui) {
  ctx.fillStyle = 'rgba(8, 12, 20, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  box(ctx, 240, 90, 800, 540, { fill: '#141d2c', stroke: INK.gold, r: 8 });
  text(ctx, 'HOW THE TIDE TRADES', 270, 130, { font: SERIF(28, 800), colour: INK.gold });
  const lines = [
    'The crowd forms on the tideline, the lowest dry terrace, marked HIGH STREET in gold.',
    'As the water rises it drives the crowd up the steps. As it falls the crowd follows it down.',
    'Dry trades (stalls, bars, kitchens, inns) shut when the water reaches their floor.',
    'If the water climbs 0.7 m past the floor, a dry trade is swamped and you pay for repairs.',
    'Stilts raise a dry trade 1.2 m. Water-workers (nets, oyster beds, salt pans, piers) earn from the flood.',
    'Nets fish where the water laps their row. Oyster beds grow underwater and are picked at low water.',
    'Salt pans fill at high water and dry to salt at low. Piers dock ferries when the water reaches them.',
    'Fresh fish and oysters spoil by the hour, and an Ice House halves it. Smokehouses turn fish and salt into sides.',
    'At 18:00 the Exchange cog buys anything over your reserve at the board price, which follows the tide.',
    'Wages and upkeep fall due at midnight. Harbour dues fall due at the end of each moon, with the Moon Ledger.',
    'The almanac prints high waters and events days ahead. A King Tide that swamps you was a choice.',
  ];
  lines.forEach((l, i) => text(ctx, `·  ${l}`, 270, 170 + i * 25, { size: 13, colour: INK.text }));
  const keys = '1–0, - pick a building, then click a green plot · click a building to inspect · U upgrade · S stilts · H hire · F let go · X demolish';
  text(ctx, 'Space pause · [ ] speed · Tab next panel · B build · M market · K hands · L ledger · ? help · Esc close', 270, 492, { size: 11.5, colour: INK.dim });
  text(ctx, keys, 270, 470, { size: 11.5, colour: INK.dim });
  text(ctx, 'Click or press any key to return', 640, 600, { size: 13, align: 'center', colour: INK.gold, weight: 800 });
  ui.hits.push({ x: 0, y: 0, w: VIEW.width, h: VIEW.height, act: 'close' });
}

/** The Moon Ledger: the profit screen at the end of each moon. */
export function drawMoonLedger(ctx, ui, report, charterMoons = CHARTER_MOONS) {
  ctx.fillStyle = 'rgba(8, 12, 20, 0.74)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const X = 70;
  const Y = 64;
  const W = 1140;
  const H = 604;
  box(ctx, X, Y, W, H, { fill: '#f1e9d6', stroke: '#8a6420', r: 6 });
  ctx.fillStyle = '#e4d8bc';
  ctx.fillRect(X + 1, Y + 1, W - 2, 64);
  text(ctx, `MOON LEDGER`, X + 28, Y + 42, { font: SERIF(30, 800), colour: '#3a2a14' });
  text(ctx, `${report.name}, year ${Math.floor(report.moon / 12) + 1} · moon ${report.moon + 1}`, X + 268, Y + 40, { font: SERIF(18, 700), colour: '#6a5330' });
  const profit = report.profit;
  text(ctx, `${signed(profit)} mk`, X + W - 28, Y + 44, { font: SERIF(34, 800), colour: profit >= 0 ? '#2f6b3a' : '#9b2f22', align: 'right' });
  text(ctx, 'PROFIT THIS MOON', X + W - 28, Y + 58, { size: 10, weight: 800, colour: '#6a5330', align: 'right' });

  // Left: the books.
  let y = Y + 96;
  const ink = '#2b2214';
  const book = report.book;
  text(ctx, 'TAKINGS', X + 28, y, { size: 11, weight: 800, colour: '#6a5330' });
  y += 18;
  for (const w of WARE_IDS) {
    goodIcon(ctx, w, X + 36, y - 4, 13);
    text(ctx, `${WARES[w].name} ×${book.units[w]}`, X + 50, y, { size: 12.5, colour: ink });
    text(ctx, marks(book.sales[w]), X + 330, y, { size: 12.5, align: 'right', colour: ink, weight: 700 });
    y += 18;
  }
  text(ctx, 'Exchange exports', X + 50, y, { size: 12.5, colour: ink });
  text(ctx, marks(book.exports), X + 330, y, { size: 12.5, align: 'right', colour: ink, weight: 700 });
  y += 18;
  text(ctx, 'Windfalls', X + 50, y, { size: 12.5, colour: ink });
  text(ctx, marks(book.windfall), X + 330, y, { size: 12.5, align: 'right', colour: ink, weight: 700 });
  y += 22;
  text(ctx, 'COSTS', X + 28, y, { size: 11, weight: 800, colour: '#6a5330' });
  y += 18;
  const costs = [['Wages', book.wages], ['Upkeep', book.upkeep], ['Harbour dues', book.dues], ['Flood repairs', book.flood], ['Fines & interest', book.fines]];
  for (const [label, v] of costs) {
    text(ctx, label, X + 50, y, { size: 12.5, colour: label === 'Flood repairs' && v > 0 ? '#9b2f22' : ink, weight: label === 'Flood repairs' && v > 0 ? 800 : 600 });
    text(ctx, `-${marks(v)}`, X + 330, y, { size: 12.5, align: 'right', colour: '#9b2f22', weight: 700 });
    y += 18;
  }
  ctx.fillStyle = '#8a6420';
  ctx.fillRect(X + 40, y - 8, 292, 1.5);
  y += 8;
  text(ctx, 'Profit', X + 50, y, { size: 14, colour: ink, weight: 800 });
  text(ctx, signed(profit), X + 330, y, { size: 14, align: 'right', colour: profit >= 0 ? '#2f6b3a' : '#9b2f22', weight: 800 });
  y += 20;
  text(ctx, `Built this moon ${marks(report.capital)} · spoiled stock ${marks(book.spoil)}`, X + 50, y, { size: 11, colour: '#6a5330' });

  // Middle: 28 days of takings and high water.
  const cx = X + 370;
  const cy = Y + 96;
  const cw = 420;
  const ch = 220;
  text(ctx, 'DAY BY DAY · takings (bars), profit (line), high water (dots)', cx, cy, { size: 11, weight: 800, colour: '#6a5330' });
  const days = report.days;
  const top = Math.max(100, ...days.map((d) => d.income));
  const bw = cw / Math.max(28, days.length);
  days.forEach((d, i) => {
    const bh = (d.income / top) * (ch - 40);
    ctx.fillStyle = d.hw > 5.2 ? '#c9604a' : '#c9a24a';
    ctx.fillRect(cx + i * bw + 1, cy + ch - bh, bw - 2, bh);
    const hy = cy + ch - (d.hw / 7) * (ch - 20);
    ctx.fillStyle = '#2f6f8f';
    ctx.beginPath();
    ctx.arc(cx + i * bw + bw / 2, hy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  days.forEach((d, i) => {
    const py = cy + ch - (Math.max(0, d.profit) / top) * (ch - 40);
    if (i === 0) ctx.moveTo(cx + i * bw + bw / 2, py);
    else ctx.lineTo(cx + i * bw + bw / 2, py);
  });
  ctx.strokeStyle = '#2f6b3a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a6420';
  ctx.fillRect(cx, cy + ch, cw, 1);
  text(ctx, 'day 1', cx, cy + ch + 14, { size: 10, colour: '#6a5330' });
  text(ctx, 'day 28', cx + cw, cy + ch + 14, { size: 10, colour: '#6a5330', align: 'right' });

  // The tide's verdict: the bad month you could have avoided.
  let vy = cy + ch + 40;
  text(ctx, 'THE TIDE\'S VERDICT', cx, vy, { size: 11, weight: 800, colour: '#6a5330' });
  vy += 20;
  const verdict = [];
  if (book.flood > 0) verdict.push(`The sea cost you ${marks(book.flood)} mk in repairs on ${report.floodDays} day${report.floodDays === 1 ? '' : 's'}${report.kingDays ? `, ${report.kingDays} of them surge days` : ''}. The almanac printed every high water ahead.`);
  if (report.unstilted > 0 && book.flood > 0) verdict.push(`${report.unstilted} dry trade${report.unstilted === 1 ? '' : 's'} on the lower four terraces still stand without stilts.`);
  if (book.turnedAway > 0) verdict.push(`${marks(book.turnedAway)} customers found a counter empty. Stock ran short.`);
  if (book.spoil > 200) verdict.push(`${marks(book.spoil)} mk of catch rotted in the stores. An Ice House would halve it.`);
  if (verdict.length === 0) verdict.push('A clean moon: no floods, no empty counters, nothing wasted.');
  for (const v of verdict.slice(0, 4)) {
    const words = v.split(' ');
    let line = '';
    for (const word of words) {
      if ((line + word).length > 64) {
        text(ctx, line, cx, vy, { size: 12, colour: ink });
        vy += 16;
        line = '';
      }
      line += `${word} `;
    }
    text(ctx, line, cx, vy, { size: 12, colour: ink });
    vy += 20;
  }

  // Right: the league of buildings by takings.
  const lx = X + 830;
  let ly = Y + 96;
  text(ctx, 'BEST EARNERS', lx, ly, { size: 11, weight: 800, colour: '#6a5330' });
  ly += 12;
  const league = [...report.buildings].sort((a, b) => b.earned - a.earned).filter((b) => b.earned > 0).slice(0, 9);
  const topEarn = league.length ? league[0].earned : 1;
  for (const b of league) {
    drawBuildingIcon(ctx, b.type, lx + 14, ly + 15, 26);
    text(ctx, `${BUILDINGS[b.type].name} ${'ABCDEF'[b.row]}${b.col + 1} · L${b.level}`, lx + 34, ly + 13, { size: 12, colour: ink, weight: 700 });
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(lx + 34, ly + 18, (200 * b.earned) / topEarn, 6);
    text(ctx, marks(b.earned), lx + 284, ly + 13, { size: 12, align: 'right', colour: ink, weight: 800 });
    ly += 32;
  }

  // Footer: worth, renown, customers, charter.
  const fy = Y + H - 70;
  ctx.fillStyle = '#e4d8bc';
  ctx.fillRect(X + 1, fy, W - 2, 69);
  coin(ctx, X + 40, fy + 26, 10);
  text(ctx, `Cash ${marks(report.cash)} mk · net worth ${marks(report.worth)} mk`, X + 58, fy + 31, { size: 15, colour: ink, weight: 800 });
  text(ctx, `${marks(book.customers)} customers on the terraces · renown ${Math.round(report.renown)}`, X + 58, fy + 52, { size: 12, colour: '#6a5330' });
  const progress = Math.max(0, Math.min(1, report.worth / CHARTER_GOAL));
  text(ctx, report.moon + 1 < charterMoons ? `CHARTER · ${charterMoons - report.moon - 1} moons left` : 'CHARTER', X + 560, fy + 22, { size: 11, weight: 800, colour: '#6a5330' });
  ctx.fillStyle = '#cbbd9c';
  ctx.fillRect(X + 560, fy + 30, 300, 12);
  ctx.fillStyle = progress >= 1 ? '#2f6b3a' : '#c9a24a';
  ctx.fillRect(X + 560, fy + 30, 300 * progress, 12);
  text(ctx, `${Math.round(progress * 100)} % of ${marks(CHARTER_GOAL)}`, X + 560, fy + 58, { size: 11, colour: '#6a5330' });
  box(ctx, X + W - 210, fy + 16, 180, 38, { fill: '#3a2a14', stroke: null, r: 4 });
  text(ctx, 'NEXT MOON ▸', X + W - 120, fy + 41, { size: 15, align: 'center', colour: INK.gold, weight: 800 });
  ui.hits.push({ x: X + W - 210, y: fy + 16, w: 180, h: 38, act: 'close' });
}

/** The newest almanac notice as a banner across the top of the plot, for a few game hours. */
export function drawNotice(ctx, state) {
  const recent = state.notices.filter((x) => state.minute - x.born < 1440);
  const n = recent.find((x) => x.tone === 'bad') ?? recent[0];
  if (!n) return;
  const colour = n.tone === 'bad' ? INK.bad : n.tone === 'good' ? INK.good : INK.gold;
  const label = n.text.length > 104 ? `${n.text.slice(0, 103)}…` : n.text;
  ctx.font = '700 12.5px "Trebuchet MS", sans-serif';
  const w = Math.min(LAYOUT.plot.w - 80, ctx.measureText(label).width + 30);
  box(ctx, 40, LAYOUT.plot.y + 8, w, 28, { fill: 'rgba(14,20,32,0.9)', stroke: colour, r: 4 });
  ctx.fillStyle = colour;
  ctx.fillRect(40, LAYOUT.plot.y + 8, 5, 28);
  text(ctx, label, 54, LAYOUT.plot.y + 27, { size: 12.5, colour: INK.text, weight: 700 });
}

/** A short line after each action (built, refused, hired) above the chart. */
export function drawToast(ctx, ui, now) {
  if (!ui.toast || now > ui.toast.until) return;
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(ui.toast.text).width + 28;
  const x = (LAYOUT.plot.w - w) / 2;
  box(ctx, x, LAYOUT.chart.y - 40, w, 28, { fill: ui.toast.ok ? 'rgba(30,60,40,0.92)' : 'rgba(80,30,26,0.92)', stroke: null, r: 4 });
  text(ctx, ui.toast.text, LAYOUT.plot.w / 2, LAYOUT.chart.y - 21, { size: 13, align: 'center', weight: 800 });
}
