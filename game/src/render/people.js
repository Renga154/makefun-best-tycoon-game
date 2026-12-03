// The crowd on screen: small walkers on each terrace's lane, coloured by kind (mud-larks in brown with
// buckets, townsfolk in slate, ferry folk in rose with parasols, sailors in stripes), bobbing as they
// walk, with a bubble when a counter was empty or too dear.

import { FOLK } from '../data/folk.js';
import { laneY, unitX } from './geometry.js';

const MOOD_MINUTES = 50;

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

function drawWalker(ctx, w, x, y, t, night) {
  const spec = FOLK[w.folk];
  const k = 1 - night * 0.45;
  const moving = w.wait <= 0;
  const bob = moving ? Math.abs(Math.sin(t * 7 + w.look * 20)) * 1.6 : 0;
  const stride = moving ? Math.sin(t * 7 + w.look * 20) * 2.2 : 0;
  // Legs.
  ctx.strokeStyle = shade('#2a2622', k);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 6 - bob);
  ctx.lineTo(x - 1 - stride, y);
  ctx.moveTo(x + 1, y - 6 - bob);
  ctx.lineTo(x + 1 + stride, y);
  ctx.stroke();
  // Body.
  ctx.fillStyle = shade(spec.colour, k);
  ctx.fillRect(x - 3, y - 13 - bob, 6, 8);
  if (w.folk === 'sailor') {
    ctx.fillStyle = shade('#e8e4da', k);
    ctx.fillRect(x - 3, y - 11 - bob, 6, 1.5);
    ctx.fillRect(x - 3, y - 8 - bob, 6, 1.5);
  }
  // Head and hat.
  ctx.fillStyle = shade('#e2b48c', k);
  ctx.beginPath();
  ctx.arc(x, y - 16 - bob, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(spec.hat, k);
  ctx.fillRect(x - 3.5, y - 19.5 - bob, 7, 2);
  if (w.folk === 'ferry' && w.look > 0.45) {
    ctx.fillStyle = shade(w.look > 0.7 ? '#f2d0d8' : '#cfe3f0', k);
    ctx.beginPath();
    ctx.arc(x + 2, y - 22 - bob, 6, Math.PI, 0);
    ctx.fill();
  }
  if (w.folk === 'lark') {
    ctx.fillStyle = shade('#8a8f96', k);
    ctx.fillRect(x + 3, y - 8 - bob, 3, 3);
  }
  if (w.bought.length > 0) {
    ctx.fillStyle = shade('#f0c35a', k);
    ctx.fillRect(x - 5, y - 9 - bob, 2, 3);
  }
}

function drawMood(ctx, w, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y - 30, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = w.mood === 'empty' ? '#6d7d8c' : '#d0453a';
  ctx.font = '800 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(w.mood === 'empty' ? '∅' : '!!', x, y - 30);
}

/** Draw the walkers on one terrace (called between that terrace's buildings and the next one down). */
export function drawWalkers(ctx, state, row, t, night) {
  for (const w of state.walkers) {
    if (w.row !== row) continue;
    const x = unitX(w.x);
    const y = laneY(row) + (w.look - 0.5) * 7;
    drawWalker(ctx, w, x, y, t, night);
    if (w.mood && state.minute - w.moodAt < MOOD_MINUTES) drawMood(ctx, w, x, y);
  }
}
