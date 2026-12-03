// The one strip across the top that holds money, time and stock: the purse and today's takings, the
// moon, day and hour, the tide now and the next high water, the four stores against their cap, the
// weather, renown and the speed dial.

import { LAYOUT, SPEEDS } from '../config.js';
import { GOODS, STOCKED } from '../data/goods.js';
import { MOONS } from '../data/names.js';
import { weatherOn } from '../sim/almanac.js';
import { incomeOf, profitOf } from '../sim/ledger.js';
import { moonAge, rising, tideKind, turningPoints } from '../sim/tide.js';
import { calendar } from '../sim/world.js';
import { stockCap } from '../sim/works.js';
import { INK, SERIF, coin, goodIcon, marks, signed, text } from './draw.js';

function pad(n) {
  return String(n).padStart(2, '0');
}

/** The moon's face: lit fraction by its age (0 new, 14 full). */
function moonIcon(ctx, cx, cy, age) {
  ctx.fillStyle = '#2b3550';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  const lit = 1 - Math.abs(age - 14) / 14;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f1e6c2';
  const offset = (1 - lit) * 16 * (age < 14 ? -1 : 1);
  ctx.beginPath();
  ctx.arc(cx + offset, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Next high water from now: { minute (absolute), height }. */
function nextHighWater(state) {
  for (let d = state.day; d <= state.day + 1; d += 1) {
    for (const p of turningPoints(d, state.surgeOf)) {
      const abs = d * 1440 + p.minute;
      if (p.high && abs > state.minute) return { minute: abs, height: p.height };
    }
  }
  return { minute: state.minute, height: state.water };
}

export function drawStrip(ctx, state, ui) {
  const { y, w, h } = LAYOUT.strip;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1f2b40');
  g.addColorStop(1, '#141c2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, w, h);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(0, y + h - 2, w, 2);

  // Logo.
  text(ctx, 'SALTMARK', 14, y + 29, { font: SERIF(25, 800), colour: INK.gold });
  text(ctx, 'THE TIDE IS THE HIGH STREET', 15, y + 44, { size: 8.5, colour: INK.dim, weight: 700 });

  // Purse.
  coin(ctx, 186, y + 20, 9);
  text(ctx, `${marks(state.cash)} mk`, 200, y + 27, { size: 20, weight: 800, colour: state.cash < 0 ? INK.bad : '#fff4d0' });
  const today = profitOf(state.ledger.today);
  text(ctx, `today ${signed(incomeOf(state.ledger.today))} in · ${signed(today)} net`, 178, y + 44, { size: 10, colour: today >= 0 ? INK.good : INK.bad });

  // Calendar.
  const c = calendar(state.minute);
  const age = moonAge(state.day);
  moonIcon(ctx, 362, y + 24, age);
  text(ctx, `${MOONS[c.moon % 12]} · Day ${c.dayOfMoon}`, 378, y + 22, { size: 14, weight: 800 });
  text(ctx, `${pad(c.hour)}:${pad(c.min)} · ${weatherOn(state.almanac, state.day).name} · year ${Math.floor(c.moon / 12) + 1}`, 378, y + 40, { size: 11, colour: INK.dim });

  // Tide.
  const up = rising(state.minute, state.surgeOf);
  const hw = nextHighWater(state);
  const hwC = calendar(hw.minute);
  text(ctx, `TIDE ${state.water.toFixed(1)} m ${up ? '▲' : '▼'}`, 556, y + 22, { size: 14, weight: 800, colour: INK.brine });
  text(ctx, `HW ${pad(hwC.hour)}:${pad(hwC.min)} ${hw.height.toFixed(1)} m · ${tideKind(state.day)}`, 556, y + 40, { size: 11, colour: INK.dim });

  // Stores.
  const cap = stockCap(state);
  let sx = 760;
  for (const good of STOCKED) {
    const v = state.stock[good];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(sx, y + 8, 78, 36);
    goodIcon(ctx, good, sx + 13, y + 21, 16);
    text(ctx, `${Math.floor(v)}`, sx + 26, y + 26, { size: 15, weight: 800 });
    text(ctx, GOODS[good].short.toUpperCase(), sx + 26, y + 39, { size: 8.5, colour: INK.dim, weight: 700 });
    ctx.fillStyle = '#2d3c55';
    ctx.fillRect(sx + 4, y + 41, 70, 3);
    ctx.fillStyle = v / cap > 0.9 ? INK.bad : GOODS[good].colour;
    ctx.fillRect(sx + 4, y + 41, Math.min(70, (70 * v) / cap), 3);
    sx += 82;
  }

  // Renown and speed.
  text(ctx, `RENOWN ${Math.round(state.renown)}`, 1098, y + 20, { size: 10, colour: INK.dim, weight: 800 });
  ctx.fillStyle = '#2d3c55';
  ctx.fillRect(1098, y + 25, 64, 4);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(1098, y + 25, (64 * state.renown) / 100, 4);
  const labels = ['II', '▶', '▶▶', '▶▶▶'];
  for (let i = 0; i < SPEEDS.length; i += 1) {
    const bx = 1170 + i * 27;
    const on = ui.speed === i;
    ctx.fillStyle = on ? INK.gold : 'rgba(255,255,255,0.08)';
    ctx.fillRect(bx, y + 12, 24, 26);
    text(ctx, labels[i], bx + 12, y + 30, { size: i === 3 ? 8 : 11, align: 'center', colour: on ? '#1b2230' : INK.text, weight: 800 });
    ui.hits.push({ x: bx, y: y + 12, w: 24, h: 26, act: 'speed', value: i });
  }
  text(ctx, `${state.walkers.length} on the terraces`, 1098, y + 42, { size: 9.5, colour: INK.dim });
}
