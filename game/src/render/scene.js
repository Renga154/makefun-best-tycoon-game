// The plot: sky and the cliff town at the top, six stone terraces with their riser walls and stairs, the
// buildings and walkers row by row from the back, then the sea drawn over everything below the waterline,
// with foam, boats, the tide staff and the gold "high street" band on the tideline.

import { COLUMNS, LAYOUT, ROWS, TERRACE } from '../config.js';
import { BUILDINGS } from '../data/buildings.js';
import { dryShare, tidelineRow } from '../sim/tide.js';
import { factorOn, surgeOn, weatherOn } from '../sim/almanac.js';
import { buildCost, rowAllowed } from '../sim/plot.js';
import { drawBuilding } from './buildings.js';
import { drawWalkers } from './people.js';
import { FONT, INK, marks, text } from './draw.js';
import { backY, baseY, frontY, laneY, slotX, waterY } from './geometry.js';
import { hash } from '../rng.js';

const PLOT_BOTTOM = LAYOUT.plot.y + LAYOUT.plot.h;
const RIGHT = TERRACE.left + COLUMNS * TERRACE.slotW;

/** How dark it is, 0 at noon to about 0.8 at midnight. */
export function nightness(minute) {
  const h = (minute % 1440) / 60;
  if (h >= 7 && h <= 18) return 0;
  if (h > 18 && h < 21.5) return ((h - 18) / 3.5) * 0.78;
  if (h >= 21.5 || h < 4.5) return 0.78;
  return 0.78 * (1 - (h - 4.5) / 2.5);
}

function drawSky(ctx, night, t) {
  const top = LAYOUT.plot.y;
  const g = ctx.createLinearGradient(0, top, 0, top + 70);
  g.addColorStop(0, night > 0.4 ? '#1a2440' : '#9cc3d6');
  g.addColorStop(1, night > 0.4 ? '#34405e' : '#e7dcc0');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, LAYOUT.plot.w, 70);
  // The cliff town of Saltmark: roofs, a chapel spire, chimneys.
  ctx.fillStyle = night > 0.4 ? '#232c40' : '#6d7d8c';
  ctx.beginPath();
  ctx.moveTo(0, top + 60);
  for (let x = 0; x <= LAYOUT.plot.w; x += 24) {
    const k = hash('roof', x);
    const h = 14 + k * 22;
    ctx.lineTo(x, top + 60 - h);
    ctx.lineTo(x + 12, top + 60 - h - 8);
    ctx.lineTo(x + 24, top + 60 - h);
  }
  ctx.lineTo(LAYOUT.plot.w, top + 60);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(540, top + 2, 6, 40);
  ctx.beginPath();
  ctx.moveTo(536, top + 4);
  ctx.lineTo(543, top - 14);
  ctx.lineTo(550, top + 4);
  ctx.fill();
  if (night > 0.2) {
    for (let x = 10; x < LAYOUT.plot.w; x += 31) {
      if (hash('win', x) < 0.55) {
        ctx.fillStyle = `rgba(255, 214, 120, ${0.4 + 0.5 * night})`;
        ctx.fillRect(x, top + 40 + hash('wy', x) * 12, 3, 3);
      }
    }
  }
  void t;
}

function stoneColour(row, night) {
  const base = [[196, 176, 140], [190, 172, 138], [178, 166, 140], [170, 164, 146], [164, 160, 150], [156, 158, 154]][row];
  const k = 1 - night * 0.62;
  return `rgb(${Math.round(base[0] * k)}, ${Math.round(base[1] * k)}, ${Math.round(base[2] * k + night * 18)})`;
}

function drawTerrace(ctx, row, night) {
  const fy = frontY(row);
  const by = backY(row);
  // Surface.
  ctx.fillStyle = stoneColour(row, night);
  ctx.fillRect(0, by, LAYOUT.plot.w, fy - by);
  // Cobbles on the lane.
  ctx.fillStyle = `rgba(60, 50, 40, ${0.08 + night * 0.1})`;
  for (let x = TERRACE.left; x < RIGHT; x += 14) ctx.fillRect(x + (row % 2) * 7, fy - 16, 9, 2);
  // Riser wall below the front edge (row A's runs down into the sea).
  const wallBottom = row === 0 ? PLOT_BOTTOM : backY(row - 1);
  const k = 1 - night * 0.6;
  ctx.fillStyle = `rgb(${Math.round(112 * k)}, ${Math.round(104 * k)}, ${Math.round(96 * k + night * 14)})`;
  ctx.fillRect(0, fy, LAYOUT.plot.w, wallBottom - fy);
  ctx.strokeStyle = `rgba(30, 26, 22, ${0.35})`;
  ctx.lineWidth = 1;
  for (let y = fy + 8; y < wallBottom; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LAYOUT.plot.w, y);
    ctx.stroke();
    const off = ((y - fy) / 8) % 2 ? 0 : 11;
    for (let x = off; x < LAYOUT.plot.w; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, fy, LAYOUT.plot.w, 2);
  // Stairs at both ends.
  for (const sx of [4, RIGHT + 4]) {
    for (let s = 0; s < 4; s += 1) {
      ctx.fillStyle = s % 2 ? `rgba(80,70,60,0.55)` : `rgba(140,128,110,0.65)`;
      ctx.fillRect(sx, fy + s * 6, 28, 6);
    }
  }
}

/** The terrace's key and floor on a plate over the left stairs, drawn above the buildings so it always reads. */
function drawRowPlate(ctx, row, night) {
  const r = ROWS[row];
  const y = backY(row) + 8;
  ctx.fillStyle = `rgba(22, 30, 46, ${0.86 - night * 0.2})`;
  ctx.fillRect(2, y, 34, 34);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(2, y, 34, 2);
  text(ctx, r.key, 19, y + 20, { size: 16, align: 'center', weight: 800, colour: '#f3ead2' });
  text(ctx, `${r.floor.toFixed(1)}m`, 19, y + 31, { size: 8.5, align: 'center', weight: 700, colour: INK.dim });
}

/** The name of each terrace, small, along its riser wall where no building stands in front. */
function drawRowName(ctx, row) {
  text(ctx, ROWS[row].name.toUpperCase(), RIGHT - 6, frontY(row) + 15, { size: 9, align: 'right', colour: 'rgba(240,232,214,0.55)', weight: 800 });
}

/** Empty plots: a pale outline with the land price; in build mode, green where the chosen type may go. */
function drawEmptySlot(ctx, row, col, ui, dry) {
  const x = slotX(col);
  const by = backY(row);
  const fy = frontY(row);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(70, 60, 45, 0.35)';
  ctx.strokeRect(x + 8, by + 6, TERRACE.slotW - 16, fy - by - 26);
  ctx.setLineDash([]);
  if (ui.tool) {
    const ok = rowAllowed(ui.tool, row);
    ctx.fillStyle = ok ? 'rgba(120, 220, 140, 0.24)' : 'rgba(0, 0, 0, 0.10)';
    ctx.fillRect(x + 8, by + 6, TERRACE.slotW - 16, fy - by - 26);
    const hovered = ui.hover && ui.hover.row === row && ui.hover.col === col;
    if (ok && !hovered) {
      text(ctx, `${marks(buildCost(ui.tool, row))} mk`, x + 50, by + 22, { size: 11.5, align: 'center', colour: '#1f3a24', weight: 800 });
      // Dry trades want dry hours; water-workers want the water near them.
      const water = BUILDINGS[ui.tool].kind === 'water';
      const share = water ? 1 - dry[row] : dry[row];
      const good = water ? share > 0.25 : share > 0.85;
      text(ctx, `${water ? 'wet' : 'dry'} ${Math.round(share * 100)}% · 7d`, x + 50, by + 35, { size: 10, align: 'center', colour: good ? '#1f3a24' : '#8a2a1c', weight: 800 });
    }
  }
}

/** The sea over everything below the waterline: translucent near the surface, deeper blue below. */
function drawWater(ctx, state, t, night) {
  const wy = waterY(state.water);
  const top = Math.max(LAYOUT.plot.y, wy);
  const g = ctx.createLinearGradient(0, top, 0, PLOT_BOTTOM);
  const n = night * 0.5;
  g.addColorStop(0, `rgba(${Math.round(70 - n * 40)}, ${Math.round(150 - n * 70)}, ${Math.round(170 - n * 60)}, 0.62)`);
  g.addColorStop(1, `rgba(${Math.round(24 - n * 10)}, ${Math.round(72 - n * 30)}, ${Math.round(104 - n * 30)}, 0.9)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, PLOT_BOTTOM);
  for (let x = 0; x <= LAYOUT.plot.w; x += 8) ctx.lineTo(x, wy + Math.sin(x / 26 + t * 1.6) * 1.6);
  ctx.lineTo(LAYOUT.plot.w, PLOT_BOTTOM);
  ctx.closePath();
  ctx.fill();
  // Foam where the sea meets the stone.
  ctx.strokeStyle = `rgba(235, 248, 246, ${0.85 - night * 0.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= LAYOUT.plot.w; x += 8) {
    const y = wy + Math.sin(x / 26 + t * 1.6) * 1.6;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = `rgba(235, 248, 246, ${0.5 - night * 0.25})`;
  for (let x = 6; x < LAYOUT.plot.w; x += 37) {
    const y = wy + 6 + ((x * 7) % 13);
    if (y < PLOT_BOTTOM - 4) ctx.fillRect(x + Math.sin(t + x) * 4, y, 10, 1.5);
  }
}

/** Fishing boats riding the surface, and a cog at anchor offshore. */
function drawBoats(ctx, state, t, night) {
  const wy = waterY(state.water);
  if (wy > PLOT_BOTTOM - 8) return;
  const boats = [[120, '#7a3f2c'], [460, '#2f5d6f'], [700, '#6f5a2c']];
  for (const [bx, hull] of boats) {
    const x = bx + Math.sin(t * 0.2 + bx) * 18;
    const y = Math.max(wy + 14, Math.min(PLOT_BOTTOM - 6, wy + 22));
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 6);
    ctx.lineTo(x + 18, y - 6);
    ctx.lineTo(x + 12, y + 2);
    ctx.lineTo(x - 12, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d8cfba';
    ctx.fillRect(x - 1, y - 26, 2, 20);
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 25);
    ctx.lineTo(x + 14, y - 9);
    ctx.lineTo(x + 1, y - 9);
    ctx.closePath();
    ctx.fill();
    if (night > 0.3) {
      ctx.fillStyle = 'rgba(255,210,120,0.9)';
      ctx.fillRect(x - 2, y - 28, 3, 3);
    }
  }
}

/** The tide staff at the right edge: metres marked, the water level and the day's high water. */
function drawStaff(ctx, state, highWater) {
  const x = RIGHT + 12;
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(x, waterY(7.5), 10, waterY(-0.5) - waterY(7.5));
  for (let m = 0; m <= 7; m += 1) {
    const y = waterY(m);
    ctx.fillStyle = m % 2 ? '#b2412e' : '#1b2230';
    ctx.fillRect(x, y - 1, 10, 2);
    text(ctx, String(m), x + 5, y - 3, { size: 9, align: 'center', colour: '#1b2230', weight: 700 });
  }
  const hy = waterY(highWater);
  ctx.strokeStyle = '#f0c35a';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(x - 8, hy);
  ctx.lineTo(x + 18, hy);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The gold band on the tideline terrace's lane: today's high street. */
function drawHighStreet(ctx, state) {
  const row = tidelineRow(state.water);
  if (row >= ROWS.length) return;
  const fy = frontY(row);
  ctx.fillStyle = 'rgba(240, 195, 90, 0.24)';
  ctx.fillRect(TERRACE.left, fy - 18, RIGHT - TERRACE.left, 17);
  ctx.strokeStyle = 'rgba(240, 195, 90, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(TERRACE.left, fy - 1);
  ctx.lineTo(RIGHT, fy - 1);
  ctx.stroke();
}

/** The high street's label, drawn over everything: which terrace, and how many walk it. */
function drawHighStreetLabel(ctx, state) {
  const row = tidelineRow(state.water);
  if (row >= ROWS.length) return;
  let count = 0;
  for (const w of state.walkers) if (w.row === row) count += 1;
  const label = `HIGH STREET · ${ROWS[row].name.toUpperCase()} · ${count} SHOPPERS`;
  ctx.font = FONT(12, 800);
  const w = ctx.measureText(label).width + 26;
  const y = backY(row) - 38 < LAYOUT.plot.y + 44 ? frontY(row) + 4 : backY(row) - 40;
  ctx.fillStyle = 'rgba(28, 22, 10, 0.88)';
  ctx.fillRect(TERRACE.left + 4, y, w, 19);
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.moveTo(TERRACE.left + 8, y + 5);
  ctx.lineTo(TERRACE.left + 16, y + 9.5);
  ctx.lineTo(TERRACE.left + 8, y + 14);
  ctx.fill();
  text(ctx, label, TERRACE.left + 20, y + 14, { size: 12, colour: INK.gold, weight: 800 });
}

/** A tag over each dry trade the sea has shut or swamped, drawn above the water so it reads. */
function drawFloodTags(ctx, state) {
  for (const b of state.buildings) {
    if (b.water === 'dry' || BUILDINGS[b.type].kind === 'water') continue;
    const swamped = b.water === 'swamped';
    const label = swamped ? 'SWAMPED' : 'SHUT';
    const x = slotX(b.col) + 50;
    const y = Math.max(LAYOUT.plot.y + 50, baseY(b.row) - 62);
    ctx.font = FONT(10, 800);
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = swamped ? 'rgba(200, 60, 45, 0.95)' : 'rgba(230, 150, 60, 0.95)';
    ctx.fillRect(x - w / 2, y, w, 15);
    text(ctx, label, x, y + 11, { size: 10, align: 'center', colour: '#fff', weight: 800 });
  }
}

/** The card over a plot about to be built on: what, where, the price and the week's dry hours. */
function drawPlacementTip(ctx, state, ui, dry) {
  const { row, col } = ui.hover;
  const spec = BUILDINGS[ui.tool];
  const cost = buildCost(ui.tool, row);
  const water = spec.kind === 'water';
  const share = water ? 1 - dry[row] : dry[row];
  const lines = [`${spec.name} · ${ROWS[row].key}${col + 1} ${ROWS[row].name}`, `${marks(cost)} mk · ${water ? 'wet' : 'dry'} ${Math.round(share * 100)}% of next 7 days`, state.cash >= cost ? 'Click to build' : 'Not enough marks'];
  const w = 214;
  const x = Math.min(LAYOUT.plot.w - w - 8, Math.max(8, slotX(col) + 50 - w / 2));
  const y = Math.max(LAYOUT.plot.y + 44, backY(row) - 108);
  ctx.fillStyle = 'rgba(14, 20, 32, 0.92)';
  ctx.fillRect(x, y, w, 52);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(x, y, w, 2);
  text(ctx, lines[0], x + 8, y + 16, { size: 11.5, weight: 800, colour: INK.gold });
  text(ctx, lines[1], x + 8, y + 31, { size: 10.5, colour: INK.text });
  text(ctx, lines[2], x + 8, y + 45, { size: 10, weight: 800, colour: state.cash >= cost ? INK.good : INK.bad });
}

/** Weather over the plot: rain streaks, a gale's slant, fog banks, a surge's bruised sky. */
function drawWeather(ctx, state, t) {
  const weather = weatherOn(state.almanac, state.day).id;
  const surge = surgeOn(state.almanac, state.day);
  const fog = factorOn(state.almanac, state.day, 'boats') < 0.3 && surge === 0;
  const { x, y, w, h } = LAYOUT.plot;
  if (surge > 0) {
    ctx.fillStyle = `rgba(40, 30, 60, ${Math.min(0.28, surge * 0.16)})`;
    ctx.fillRect(x, y, w, h);
  }
  if (weather === 'rain' || weather === 'gale' || surge > 0) {
    const slant = weather === 'gale' || surge > 0 ? 9 : 3;
    ctx.strokeStyle = 'rgba(200, 215, 235, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 140; i += 1) {
      const rx = (hash('rx', i) * w + t * 60 * slant) % w;
      const ry = y + ((hash('ry', i) * h + t * 420) % h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - slant, ry + 14);
    }
    ctx.stroke();
  }
  if (fog) {
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = 'rgba(225, 230, 232, 0.16)';
      ctx.fillRect(x, y + 120 + i * 90 + Math.sin(t * 0.3 + i) * 10, w, 46);
    }
  }
}

/** Coins and frowns floating up where sales happen. */
function drawPops(ctx, state) {
  for (const p of state.pops) {
    const age = (state.minute - p.born) / 70;
    if (age < 0 || age > 1) continue;
    const x = TERRACE.left + p.x * TERRACE.slotW;
    const y = laneY(p.row) - 30 - age * 34;
    ctx.globalAlpha = 1 - age * age;
    if (p.kind === 'coin') {
      ctx.fillStyle = '#b8862b';
      ctx.beginPath();
      ctx.arc(x, y + 1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK.gold;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `+${p.amount}`, x + 8, y + 4, { size: 11, colour: '#fff3c4', weight: 800 });
    }
    ctx.globalAlpha = 1;
  }
}

/** Draw the whole plot. `ui` carries hover, selection and the build tool. */
export function drawScene(ctx, state, ui, t, highWater) {
  const night = nightness(state.minute);
  ctx.save();
  ctx.beginPath();
  ctx.rect(LAYOUT.plot.x, LAYOUT.plot.y, LAYOUT.plot.w, LAYOUT.plot.h);
  ctx.clip();
  drawSky(ctx, night, t);
  const dry = ui.tool ? ROWS.map((r) => dryShare(r.floor, state.minute, 7, state.surgeOf)) : null;
  for (let row = ROWS.length - 1; row >= 0; row -= 1) {
    drawTerrace(ctx, row, night);
    for (let col = 0; col < COLUMNS; col += 1) {
      const uid = state.grid[row][col];
      if (!uid) drawEmptySlot(ctx, row, col, ui, dry);
    }
    if (row === tidelineRow(state.water)) drawHighStreet(ctx, state);
    for (let col = 0; col < COLUMNS; col += 1) {
      const uid = state.grid[row][col];
      if (!uid) continue;
      const b = state.byUid.get(uid);
      drawBuilding(ctx, b, slotX(col), baseY(row), { t, night, selected: ui.selected === uid, ghost: false });
    }
    drawWalkers(ctx, state, row, t, night);
    drawRowName(ctx, row);
  }
  const placing = ui.hover && ui.tool && !state.grid[ui.hover.row][ui.hover.col] && rowAllowed(ui.tool, ui.hover.row);
  if (placing) {
    drawBuilding(ctx, { type: ui.tool, level: 1, stilts: false, condition: 1, working: false, water: 'dry', store: 0 }, slotX(ui.hover.col), baseY(ui.hover.row), { t, night, selected: false, ghost: true });
  }
  drawWater(ctx, state, t, night);
  drawBoats(ctx, state, t, night);
  drawStaff(ctx, state, highWater);
  drawWeather(ctx, state, t);
  if (night > 0) {
    ctx.fillStyle = `rgba(10, 16, 40, ${night * 0.32})`;
    ctx.fillRect(LAYOUT.plot.x, LAYOUT.plot.y, LAYOUT.plot.w, LAYOUT.plot.h);
  }
  for (let row = 0; row < ROWS.length; row += 1) drawRowPlate(ctx, row, night);
  drawFloodTags(ctx, state);
  drawPops(ctx, state);
  drawHighStreetLabel(ctx, state);
  if (placing) drawPlacementTip(ctx, state, ui, dry);
  if (ui.hover && !ui.tool) {
    const { row, col } = ui.hover;
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(slotX(col) + 6, backY(row) - 30, TERRACE.slotW - 12, frontY(row) - backY(row) + 28);
  }
  ctx.restore();
}
