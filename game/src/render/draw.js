// Small drawing helpers every panel shares: the palette, fonts, rounded boxes, number formats, sparkline
// and the goods' little icons.

export const INK = {
  night: '#0f1622',
  panel: '#172131',
  panel2: '#1e2a3d',
  line: '#2d3c55',
  text: '#e9e3d3',
  dim: '#93a0b4',
  faint: '#5d6b82',
  gold: '#f0c35a',
  good: '#7fd18b',
  bad: '#ef7a6a',
  sea: '#2f6f8f',
  foam: '#e6f4f4',
  brine: '#9fd3d8',
};

export const FONT = (size, weight = 600) => `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
export const SERIF = (size, weight = 700) => `${weight} ${size}px Georgia, "Times New Roman", serif`;

/** Whole marks with thousands separators: 12480 → "12,480". */
export function marks(n) {
  const v = Math.round(n);
  return (v < 0 ? '-' : '') + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Signed marks for deltas: "+412" or "-96". */
export function signed(n) {
  const v = Math.round(n);
  return (v >= 0 ? '+' : '') + marks(v);
}

export function text(ctx, str, x, y, { size = 13, colour = INK.text, align = 'left', weight = 600, font = null, base = 'alphabetic' } = {}) {
  ctx.font = font ?? FONT(size, weight);
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(str, x, y);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function box(ctx, x, y, w, h, { fill = INK.panel2, stroke = INK.line, r = 6 } = {}) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** A small line chart of values in a box; `colour` the line, optional fill beneath. */
export function sparkline(ctx, values, x, y, w, h, colour, { fill = null, min = null, max = null } = {}) {
  if (values.length < 2) return;
  let lo = min ?? Math.min(...values);
  let hi = max ?? Math.max(...values);
  if (hi - lo < 1e-6) {
    hi += 1;
    lo -= 1;
  }
  ctx.beginPath();
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - ((v - lo) / (hi - lo)) * h;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (fill) {
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** The goods' icons: a fish, a shell, a sack, a smoked side, a bowl and a bed, about `s` px across. */
export function goodIcon(ctx, good, cx, cy, s = 14) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 14, s / 14);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#1b2230';
  switch (good) {
    case 'fish':
      ctx.fillStyle = '#8fb8c9';
      ctx.beginPath();
      ctx.ellipse(-1, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
      ctx.moveTo(4, 0);
      ctx.lineTo(7.5, -3.5);
      ctx.lineTo(7.5, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b2230';
      ctx.fillRect(-4.5, -1, 1.4, 1.4);
      break;
    case 'oyster':
      ctx.fillStyle = '#d9cdb0';
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(-8, 2, -6, -6, 0, -5);
      ctx.bezierCurveTo(6, -6, 8, 2, 0, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#8c7f63';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(-3, -3);
      ctx.moveTo(0, 4);
      ctx.lineTo(3, -3);
      ctx.stroke();
      break;
    case 'salt':
      ctx.fillStyle = '#e9e2cf';
      ctx.beginPath();
      ctx.moveTo(-5, 6);
      ctx.lineTo(-6, -2);
      ctx.quadraticCurveTo(-4, -6, 0, -4);
      ctx.quadraticCurveTo(4, -6, 6, -2);
      ctx.lineTo(5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9aa6b2';
      ctx.fillRect(-3, 0, 6, 1.5);
      break;
    case 'smoked':
      ctx.fillStyle = '#c07a3e';
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.quadraticCurveTo(0, -6, 7, -1);
      ctx.lineTo(6, 3);
      ctx.quadraticCurveTo(0, 5, -6, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#7a4419';
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.lineTo(-2, 3);
      ctx.moveTo(1, -3);
      ctx.lineTo(2, 3);
      ctx.stroke();
      break;
    case 'chowder':
      ctx.fillStyle = '#e3b45a';
      ctx.beginPath();
      ctx.ellipse(0, -1, 7, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5a3a';
      ctx.beginPath();
      ctx.moveTo(-7, -1);
      ctx.quadraticCurveTo(0, 10, 7, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'bed':
      ctx.fillStyle = '#9b8ad0';
      ctx.fillRect(-7, -1, 14, 5);
      ctx.strokeRect(-7, -1, 14, 5);
      ctx.fillStyle = '#efe8d8';
      ctx.fillRect(-6, -4, 5, 3);
      ctx.fillStyle = '#5b4a35';
      ctx.fillRect(-8, -5, 1.6, 11);
      break;
    default:
      ctx.fillStyle = INK.gold;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

/** A gold coin with an embossed anchor-ish mark, the visible arrival of money. */
export function coin(ctx, cx, cy, r = 6) {
  ctx.fillStyle = '#b8862b';
  ctx.beginPath();
  ctx.arc(cx, cy + 1, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6420';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.5);
  ctx.lineTo(cx, cy + r * 0.45);
  ctx.moveTo(cx - r * 0.4, cy + r * 0.2);
  ctx.quadraticCurveTo(cx, cy + r * 0.7, cx + r * 0.4, cy + r * 0.2);
  ctx.stroke();
}
