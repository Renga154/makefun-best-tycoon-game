// The tide chart under the plot: the last 24 hours and the almanac's next 48, against each terrace's
// floor, so you can read when the water will shut a row; gold bars are the takings of each past hour.

import { LAYOUT, ROWS } from '../config.js';
import { tideHeight } from '../sim/tide.js';
import { INK, marks, text } from './draw.js';

const PAST = 24 * 60;
const AHEAD = 48 * 60;

export function drawChart(ctx, state) {
  const { x, y, w, h } = LAYOUT.chart;
  ctx.fillStyle = '#101826';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = INK.line;
  ctx.fillRect(x, y, w, 1);
  const left = x + 54;
  const right = x + w - 10;
  const top = y + 8;
  const bottom = y + h - 14;
  const t0 = state.minute - PAST;
  const tx = (t) => left + ((t - t0) / (PAST + AHEAD)) * (right - left);
  const hy = (m) => bottom - (m / 7.5) * (bottom - top);
  // Terrace floors.
  for (let r = 0; r < ROWS.length; r += 1) {
    const yy = hy(ROWS[r].floor);
    ctx.fillStyle = 'rgba(147,160,180,0.16)';
    ctx.fillRect(left, yy, right - left, 1);
    text(ctx, ROWS[r].key, left - 8, yy + 3, { size: 8.5, align: 'right', colour: INK.faint, weight: 800 });
  }
  // Day boundaries.
  for (let d = Math.ceil(t0 / 1440); d * 1440 < state.minute + AHEAD; d += 1) {
    const xx = tx(d * 1440);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(xx, top, 1, bottom - top);
  }
  // Takings per past hour.
  let topIncome = 50;
  for (const s of state.hourly) topIncome = Math.max(topIncome, s.income);
  for (const s of state.hourly) {
    if (s.t < t0) continue;
    const bh = (s.income / topIncome) * (bottom - top) * 0.6;
    ctx.fillStyle = 'rgba(240,195,90,0.55)';
    ctx.fillRect(tx(s.t - 60) + 1, bottom - bh, Math.max(1, tx(s.t) - tx(s.t - 60) - 2), bh);
  }
  // The tide curve: solid for what happened, dashed for the almanac's forecast.
  for (const [from, to, dash] of [[t0, state.minute, []], [state.minute, state.minute + AHEAD, [4, 3]]]) {
    ctx.beginPath();
    for (let t = from; t <= to; t += 20) {
      const yy = hy(tideHeight(t, state.surgeOf));
      if (t === from) ctx.moveTo(tx(t), yy);
      else ctx.lineTo(tx(t), yy);
    }
    ctx.setLineDash(dash);
    ctx.strokeStyle = INK.brine;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const nx = tx(state.minute);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(nx - 1, top - 2, 2, bottom - top + 4);
  ctx.beginPath();
  ctx.arc(nx, hy(state.water), 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'TIDE', x + 8, y + 22, { size: 10, colour: INK.brine, weight: 800 });
  text(ctx, 'm', x + 8, y + 34, { size: 9, colour: INK.faint });
  text(ctx, 'past 24 h', left + 4, y + h - 3, { size: 9, colour: INK.faint });
  text(ctx, 'NOW', nx, y + h - 3, { size: 9, colour: INK.gold, align: 'center', weight: 800 });
  text(ctx, 'almanac · next 48 h', right - 4, y + h - 3, { size: 9, colour: INK.faint, align: 'right' });
  const lastDay = state.ledger.days[state.ledger.days.length - 1];
  if (lastDay) text(ctx, `yesterday ${marks(lastDay.income)} mk in · high water ${lastDay.hw.toFixed(1)} m`, nx - 10, y + 18, { size: 9.5, colour: INK.dim, align: 'right' });
}
