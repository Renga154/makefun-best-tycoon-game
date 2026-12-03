// SALTMARK building art. Every building is drawn in code, flat-shaded: a lighter front face, a darker
// side face to the right, and a thin dark outline. Each drawer works in slot-local coordinates: x runs
// 0..100 across the slot, y = 0 is the ground line and up is negative. The footprint stays inside 8..92.
//
// drawBuilding(ctx, b, x, y, opts) draws one building in its slot; drawBuildingIcon(ctx, type, cx, cy, size)
// draws the same silhouette, shrunk, for the build menu. Neither uses shadows or per-pixel work.

const OUT = 'rgba(27,34,48,0.7)';
const TAU = Math.PI * 2;

const P = {
  slate: '#5b7088', slateD: '#43536a', roof: '#4d5b70', roofD: '#36425a',
  timber: '#8a6a4a', timberD: '#6a4f36', timberL: '#a8855e', post: '#4f3d2c',
  tar: '#45403c', tarD: '#2f2b29', tarLine: '#5c554e',
  white: '#ece6d8', whiteD: '#c6bead',
  terra: '#c4653f', terraD: '#94472c',
  copper: '#62ab9a', copperD: '#417f72',
  stone: '#bccbd4', stoneD: '#93a8b6', stoneL: '#d6e2e8',
  brick: '#9c4c3a', brickD: '#74372a', brickLine: '#7e3c2e',
  red: '#d33a30', redD: '#a52a23', gold: '#f2c14e', blue: '#3f7fb5', navy: '#24405e',
  cream: '#e9dcc0', creamD: '#c9b996',
  mud: '#6e5c45', mudD: '#57483a',
  salt: '#f7f4ee', saltD: '#d3cec4', brine: '#9fc8d0', brineD: '#7fb0bb', clay: '#bb855a', clayD: '#93643f',
  net: '#7d5c3c', netD: '#4d3826', weed: '#5f7d3c', icicle: '#eaf7fc', orange: '#e39a3b',
  fish: '#93abba', fishD: '#6c8798', bag: '#5d6b5d', bagD: '#465246', shell: '#e9e0cd',
  door: '#221b19', green: '#2f5d50', glass: '#34445c', lamp: '#ffe9a0',
};

// Per-draw state, set once at the top of drawBuilding / drawBuildingIcon.
let X = null;      // the context
let LW = 1;        // one logical pixel of outline at the current scale
let NIGHT = 0;     // 0..1
let DK = 0;        // damage darkening 0..~0.4

// ---------------------------------------------------------------- colour helpers (cached)

const cache = new Map();
function rgbOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Darken a hex colour toward a muddy brown by the current damage factor. */
function C(hex) {
  if (DK <= 0 || hex[0] !== '#') return hex;
  const key = hex + DK;
  let v = cache.get(key);
  if (v === undefined) {
    const [r, g, b] = rgbOf(hex);
    const k = 1 - DK;
    v = `rgb(${Math.round(r * k + 40 * DK)},${Math.round(g * k + 38 * DK)},${Math.round(b * k + 26 * DK)})`;
    cache.set(key, v);
  }
  return v;
}
function mixHex(a, b, k) {
  k = Math.round(k * 20) / 20;
  const key = a + b + k;
  let v = cache.get(key);
  if (v === undefined) {
    const A = rgbOf(a), B = rgbOf(b);
    v = `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`;
    cache.set(key, v);
  }
  return v;
}

// ---------------------------------------------------------------- drawing primitives

function poly(fill, pts, noStroke) {
  X.beginPath();
  X.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) X.lineTo(pts[i], pts[i + 1]);
  X.closePath();
  X.fillStyle = C(fill);
  X.fill();
  if (!noStroke) X.stroke();
}
function rect(fill, x, y, w, h, noStroke) {
  X.fillStyle = C(fill);
  X.fillRect(x, y, w, h);
  if (!noStroke) X.strokeRect(x, y, w, h);
}
function ell(fill, cx, cy, rx, ry, upperHalf, noStroke) {
  X.beginPath();
  if (upperHalf) X.ellipse(cx, cy, rx, ry, 0, Math.PI, TAU);
  else X.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  X.closePath();
  X.fillStyle = C(fill);
  X.fill();
  if (!noStroke) X.stroke();
}
function line(col, w, x1, y1, x2, y2) {
  X.strokeStyle = C(col);
  X.lineWidth = w * LW;
  X.beginPath();
  X.moveTo(x1, y1);
  X.lineTo(x2, y2);
  X.stroke();
  X.strokeStyle = OUT;
  X.lineWidth = LW;
}
/** A block: front rect x0..x1 from base up to top, a darker side face on the right, optional flat top. */
function box(x0, x1, base, top, front, side, d = 8, topCol) {
  poly(side, [x1, base, x1 + d, base - d / 2, x1 + d, top - d / 2, x1, top]);
  if (topCol) poly(topCol, [x0, top, x1, top, x1 + d, top - d / 2, x0 + d, top - d / 2]);
  rect(front, x0, top, x1 - x0, base - top);
}
/** A front-facing gable: wall triangle plus the right roof slope running back. */
function gable(x0, x1, top, rh, wall, roof, roofD, d = 8) {
  const mid = (x0 + x1) / 2;
  poly(roofD, [mid, top - rh, x1 + 3, top + 2, x1 + 3 + d, top + 2 - d / 2, mid + d, top - rh - d / 2]);
  poly(wall, [x0, top, x1, top, mid, top - rh]);
  X.lineCap = 'round';
  X.strokeStyle = C(roof);
  X.lineWidth = 3.5 * LW;
  X.beginPath();
  X.moveTo(x0 - 3, top + 2);
  X.lineTo(mid, top - rh - 1);
  X.lineTo(x1 + 3, top + 2);
  X.stroke();
  X.strokeStyle = OUT;
  X.lineWidth = LW;
  X.lineCap = 'butt';
}
/** A hipped roof seen from the front: eaves along the front, ridge set back. */
function hipRoof(x0, x1, top, rh, roof, roofD, d = 8, inset = 6) {
  poly(roofD, [x1 + 3, top + 1, x1 + d + 3, top + 1 - d / 2, x1 - inset + d / 2, top - rh, x1 - inset, top - rh]);
  poly(roof, [x0 - 3, top + 1, x1 + 3, top + 1, x1 - inset, top - rh, x0 + inset, top - rh]);
}
function win(x, y, w, h) {
  if (NIGHT > 0.15) {
    X.globalCompositeOperation = 'lighter';
    X.fillStyle = `rgba(150,100,30,${(0.45 * NIGHT).toFixed(3)})`;
    X.fillRect(x - 2, y - 2, w + 4, h + 4);
    X.globalCompositeOperation = 'source-over';
  }
  X.fillStyle = mixHex(DK > 0 ? '#2a3446' : P.glass, '#ffd06a', NIGHT);
  X.fillRect(x, y, w, h);
  X.strokeRect(x, y, w, h);
  if (w >= 7) line('#1b2230', 1, x + w / 2, y, x + w / 2, y + h);
}
/** An additive warm glow disc (cheap: one arc with the 'lighter' blend). */
function glow(x, y, r, a) {
  X.globalCompositeOperation = 'lighter';
  X.fillStyle = `rgba(255,170,30,${(a * 0.6).toFixed(3)})`;
  X.beginPath();
  X.arc(x, y, r, 0, TAU);
  X.fill();
  X.fillStyle = `rgba(255,200,60,${(a * 0.6).toFixed(3)})`;
  X.beginPath();
  X.arc(x, y, r * 0.6, 0, TAU);
  X.fill();
  X.globalCompositeOperation = 'source-over';
}
function flag(x, base, top, col, t, wave) {
  line(P.post, 1.5, x, base, x, top);
  const w = wave ? Math.sin(t * 5 + x) * 1.6 : 0;
  poly(col, [x, top, x + 11, top + 2.5 + w, x, top + 6]);
}
const BUNT = ['#d33a30', '#f2c14e', '#3f7fb5', '#ece6d8'];
function bunting(x1, y1, x2, y2, sag, n) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
  X.strokeStyle = 'rgba(27,34,48,0.6)';
  X.lineWidth = LW;
  X.beginPath();
  X.moveTo(x1, y1);
  X.quadraticCurveTo(mx, my, x2, y2);
  X.stroke();
  X.strokeStyle = OUT;
  for (let i = 1; i < n; i++) {
    const u = i / n, v = 1 - u;
    const px = v * v * x1 + 2 * u * v * mx + u * u * x2;
    const py = v * v * y1 + 2 * u * v * my + u * u * y2;
    poly(BUNT[i % 4], [px - 2.6, py, px + 2.6, py, px, py + 5.5], true);
  }
}
function rrectPath(x, y, w, h, r) {
  X.beginPath();
  X.moveTo(x + r, y);
  X.arcTo(x + w, y, x + w, y + h, r);
  X.arcTo(x + w, y + h, x, y + h, r);
  X.arcTo(x, y + h, x, y, r);
  X.arcTo(x, y, x + w, y, r);
  X.closePath();
}
function sparkle(x, y, s, a) {
  if (a <= 0.02) return;
  X.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
  X.beginPath();
  X.moveTo(x, y - s); X.lineTo(x + s * 0.25, y - s * 0.25); X.lineTo(x + s, y); X.lineTo(x + s * 0.25, y + s * 0.25);
  X.lineTo(x, y + s); X.lineTo(x - s * 0.25, y + s * 0.25); X.lineTo(x - s, y); X.lineTo(x - s * 0.25, y - s * 0.25);
  X.closePath();
  X.fill();
}

// ---------------------------------------------------------------- the eleven buildings
// Each returns { f: [x0, y0, x1, y1] the main front face (for damage marks), h: height above ground }.

function drawNet(b, lv, t, work) {
  const sway = work ? Math.sin(t * 1.7) * 3.2 : 0;
  // drying poles and the draped net
  rect(P.timberD, 68, -62, 3, 62);
  rect(P.timberD, 87, -62, 3, 62);
  rect(P.timber, 65, -60, 28, 3);
  // draped net: two hanging tails with a deep sag between them
  X.beginPath();
  X.moveTo(68, -57);
  X.lineTo(91, -57);
  X.lineTo(92 + sway * 0.4, -22);
  X.quadraticCurveTo(80 + sway, -46, 67 + sway * 0.4, -22);
  X.closePath();
  X.fillStyle = C(P.net);
  X.fill();
  X.stroke();
  for (const [xt, xb] of [[72, 70], [76, 75], [83, 85], [87, 89]]) line(P.netD, 1, xt, -57, xb + sway * 0.5, -27);
  for (let j = 1; j < 3; j++) {
    const yy = -57 + j * 6;
    line(P.netD, 1, 68.5 + sway * 0.1 * j, yy, 90.5 + sway * 0.1 * j, yy);
  }
  ell(P.orange, 68 + sway * 0.4, -23, 2.3, 2.3);
  ell(P.orange, 91 + sway * 0.4, -23, 2.3, 2.3);
  ell(P.orange, 80 + sway * 0.9, -36, 2.3, 2.3);
  // lean-to on the left
  const top = lv >= 2 ? -40 : -28;
  poly(P.timberD, [10, 0, 24, 0, 24, -21, 10, -14]);
  line(P.tarLine, 1, 15, -1, 15, -15);
  line(P.tarLine, 1, 20, -1, 20, -18);
  poly(P.tar, [7, -13, 24, -23, 24, -20, 7, -11]);
  // the tarred shed
  box(22, 56, 0, top, P.tar, P.tarD, 8);
  for (let xx = 27; xx < 56; xx += 6) line(P.tarLine, 1, xx, top + 2, xx, -1);
  gable(22, 56, top, 15, P.tar, P.timberL, P.timberD, 8);
  rect(P.timberD, 30, -19, 11, 19);
  line(P.tarD, 1, 35.5, -19, 35.5, 0);
  win(45, -20, 7, 7);
  if (lv >= 2) {
    rect(P.timberD, 35, top + 3, 8, 8);
    line(P.timber, 2, 39, top - 4, 39, top - 9);
    ell(P.orange, 49, top + 8, 2.6, 2.6);
    ell(P.white, 28, top + 8, 2.6, 2.6);
  }
  if (lv >= 3) {
    flag(88.5, -62, -72, P.red, t, work);
    bunting(39, top - 15, 66, -59, 5, 6);
  }
  return { f: [22, top, 56, 0], h: lv >= 3 ? 72 : 62 };
}

function drawBed(b, lv, t, work) {
  const store = Math.max(0, Math.min(90, b.store || 0));
  poly(P.mud, [6, 2, 94, 2, 90, -5, 10, -5]);
  // marker posts
  for (const px of [10, 88]) {
    rect(P.timberD, px, -40, 3, 40);
    rect(P.red, px, -40, 3, 5);
    rect(P.white, px, -35, 3, 4);
  }
  flag(89.5, -40, -46, P.gold, t, work);
  const racks = lv >= 2 ? [[-8, -30, 20, 84], [0, -16, 16, 86]] : [[0, -16, 16, 86]];
  let bagIndex = 0;
  for (const [g, bar, x0, x1] of racks) {
    // trestle legs
    for (let lx = x0 + 4; lx <= x1 - 2; lx += 17) {
      line(P.post, 1.6, lx - 4, g, lx + 4, bar);
      line(P.post, 1.6, lx + 4, g, lx - 4, bar);
    }
    rect(P.timber, x0, bar - 1, x1 - x0, 3);
    // mesh bags with shell clusters
    const n = Math.floor((x1 - x0) / 17);
    for (let i = 0; i < n; i++) {
      const bx = x0 + 2 + i * 17;
      rect(P.bag, bx, bar - 9, 14, 8);
      line(P.bagD, 1, bx + 4.7, bar - 9, bx + 4.7, bar - 1);
      line(P.bagD, 1, bx + 9.3, bar - 9, bx + 9.3, bar - 1);
      const shells = Math.round((store / 90) * 4 + ((bagIndex * 7) % 3) * 0.2 - 0.2);
      for (let s = 0; s < shells; s++) {
        ell(P.shell, bx + 3 + s * 3, bar - 9 - (s % 2) * 1.5, 2.4, 1.7);
      }
      bagIndex++;
    }
  }
  if (lv >= 3) bunting(11, -38, 89, -38, 8, 9);
  return { f: [16, -24, 86, 0], h: 46 };
}

function drawPan(b, lv, t, work) {
  const store = Math.max(0, Math.min(90, b.store || 0));
  if (lv >= 3) {
    // wind pump at the back
    rect(P.timberD, 23, -62, 3, 46);
    line(P.post, 1.5, 18, -18, 24.5, -50);
    line(P.post, 1.5, 31, -18, 24.5, -50);
    const a = work ? t * 3 : 0.4;
    for (let i = 0; i < 4; i++) {
      const ang = a + i * Math.PI / 2;
      const ex = 24.5 + Math.cos(ang) * 11, ey = -60 + Math.sin(ang) * 11;
      const px = -Math.sin(ang) * 3, py = Math.cos(ang) * 3;
      poly(P.white, [24.5, -60, ex, ey, ex + px, ey + py, 24.5 + px * 0.4, -60 + py * 0.4]);
    }
    ell(P.timberD, 24.5, -60, 1.8, 1.8);
  }
  if (lv >= 2) {
    // salt store hut behind
    box(60, 82, -16, -36, P.timberL, P.timber, 6);
    gable(60, 82, -36, 9, P.timberL, P.roof, P.roofD, 6);
    rect(P.timberD, 67, -30, 8, 12);
  }
  const pans = [[10, 47], [53, 90]];
  pans.forEach(([x0, x1], i) => {
    poly(P.clay, [x0 + 3, -18, x1 - 3, -18, x1, -5, x0, -5]);
    poly(P.brine, [x0 + 6, -16, x1 - 6, -16, x1 - 4, -7, x0 + 4, -7], true);
    line(P.white, 1, x0 + 9, -10, x0 + 16, -10);
    rect(P.clayD, x0, -5, x1 - x0, 5);
    // salt heap
    const s = 0.45 + (store / 90) * 0.8;
    const hx = (x0 + x1) / 2 + (i ? 2 : -3), hb = -10;
    const hw = 11 * s, hh = 15 * s;
    poly(P.saltD, [hx, hb - hh, hx + hw, hb, hx, hb]);
    poly(P.salt, [hx - hw, hb, hx, hb - hh, hx + hw * 0.15, hb]);
    X.beginPath();
    X.moveTo(hx - hw, hb); X.lineTo(hx, hb - hh); X.lineTo(hx + hw, hb);
    X.stroke();
    if (work) sparkle(hx - hw * 0.25, hb - hh * 0.7, 3.5, Math.max(0, Math.sin(t * 2.6 + i * 2.1)) * 0.95);
    if (i === 0) {
      line(P.timberD, 1.6, hx + hw + 2, -8, hx + hw + 9, -30);
      line(P.timberD, 2, hx + hw + 5, -32, hx + hw + 13, -28);
    }
  });
  // sluice gate between the pans
  rect(P.timberD, 46, -24, 2.5, 24);
  rect(P.timberD, 51.5, -24, 2.5, 24);
  rect(P.timber, 45, -26, 10, 3);
  const lift = work ? 6 : 0;
  rect(P.timberL, 48.5, -13 - lift, 3, 12);
  return { f: [10, -5, 90, 0], h: lv >= 3 ? 72 : lv >= 2 ? 46 : 34 };
}

function drawPier(b, lv, t, work) {
  // piles
  for (const px of [11, 29, 47, 65, 83]) {
    rect(P.post, px, -13, 5, 13);
    rect('#4f6a4a', px, -4, 5, 4, true);
  }
  // deck
  poly(P.timber, [8, -16, 92, -16, 88, -22, 12, -22]);
  for (let xx = 18; xx < 88; xx += 8) line(P.timberD, 1, xx, -21.5, xx - 1, -16.5);
  rect(P.timberD, 8, -16, 84, 4);
  // ticket hut
  box(14, 36, -19, -40, P.white, P.whiteD, 6);
  if (lv >= 2) {
    box(17, 33, -40, -52, P.white, P.whiteD, 5);
    win(21, -49, 8, 6);
    gable(17, 33, -52, 8, P.white, P.roof, P.roofD, 5);
  } else {
    gable(14, 36, -40, 10, P.white, P.roof, P.roofD, 6);
  }
  win(18, -35, 7, 7);
  rect(P.slate, 27, -35, 7, 16);
  rect(P.red, 15, -40, 20, 3);
  // bollards
  for (const bx of [48, 66]) {
    rect('#2e3440', bx, -26, 5, 6);
    ell('#3d4554', bx + 2.5, -26, 3.2, 1.6);
  }
  // lantern post
  rect('#2e3440', 84, -60, 3, 40);
  line('#2e3440', 1.5, 85.5, -58, 80, -58);
  if (NIGHT > 0.1) glow(85.5, -62, 8, 0.8 * NIGHT);
  rect('#2e3440', 82, -67, 7, 2);
  X.fillStyle = mixHex('#c9b98a', '#ffe08a', Math.max(NIGHT, work ? 0.4 : 0));
  X.fillRect(83, -65, 5, 6);
  X.strokeRect(83, -65, 5, 6);
  if (lv >= 3) {
    bunting(25, -60, 84, -64, 6, 9);
    flag(25, -60, -70, P.blue, t, work);
  }
  if (work) {
    // the ferry moored alongside
    const bob = Math.sin(t * 1.6) * 1.2;
    X.save();
    X.translate(0, bob);
    rect(P.white, 57, -20, 20, 10);
    win(60, -18, 4, 4);
    win(66, -18, 4, 4);
    rect('#2e3440', 72, -26, 3, 6);
    poly(P.red, [42, -10, 92, -10, 87, 0, 48, 0]);
    line(P.white, 1.5, 45, -6.5, 89, -6.5);
    X.restore();
  }
  return { f: [8, -16, 92, -12], h: lv >= 3 ? 70 : 67 };
}

function drawStall(b, lv, t, work) {
  const sway = work ? Math.sin(t * 2.2) * 1.5 : 0;
  // posts
  rect(P.timberD, 24, -56, 3, 30);
  rect(P.timberD, 69, -56, 3, 30);
  // cart body
  box(22, 74, -8, -28, P.timber, P.timberD, 7);
  line(P.timberD, 1, 22, -18, 74, -18);
  rect(P.white, 26, -31, 44, 3);
  for (let i = 0; i < 4; i++) ell(P.fish, 31 + i * 11, -31.5, 4.5, 1.8);
  // hanging fish under the awning
  for (const fx of [34, 47, 60]) {
    const dx = sway * (fx === 47 ? -1 : 1);
    ell(P.fish, fx + dx, -38, 2.6, 5);
    poly(P.fishD, [fx + dx, -42, fx + dx - 3, -45, fx + dx + 3, -45]);
  }
  // wheels
  for (const wx of [32, 64]) {
    ell(P.timberD, wx, -8, 8, 8);
    ell(P.timberL, wx, -8, 5.5, 5.5);
    line(P.timberD, 1.4, wx - 5.5, -8, wx + 5.5, -8);
    line(P.timberD, 1.4, wx, -13.5, wx, -2.5);
    ell(P.post, wx, -8, 1.8, 1.8);
  }
  // striped awning with scallops
  const n = 7;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n;
    poly(i % 2 ? P.white : P.red, [20 + 58 * u0, -58, 20 + 58 * u1, -58, 14 + 70 * u1, -45, 14 + 70 * u0, -45], true);
  }
  for (let i = 0; i < n; i++) {
    const cx = 14 + 70 * (i + 0.5) / n;
    X.beginPath();
    X.arc(cx, -45, 5, 0, Math.PI);
    X.fillStyle = C(i % 2 ? P.white : P.red);
    X.fill();
    X.stroke();
  }
  X.beginPath();
  X.moveTo(20, -58); X.lineTo(78, -58); X.lineTo(84, -45); X.lineTo(14, -45);
  X.closePath();
  X.stroke();
  // fish crate
  if (lv >= 3) {
    rect(P.timberL, 78, -23, 13, 10);
    ell(P.fish, 82, -23, 3, 1.6);
    ell(P.fish, 87, -23, 3, 1.6);
  }
  rect(P.timberL, 76, -13, 15, 13);
  line(P.timber, 1, 76, -6.5, 91, -6.5);
  ell(P.fish, 80, -13, 3.2, 1.8);
  ell(P.fish, 86.5, -13.5, 3.2, 1.8);
  if (lv >= 2) {
    rect(P.timberD, 46, -62, 3, 5);
    rect(P.navy, 33, -71, 29, 10);
    ell(P.white, 45.5, -66, 7, 2.6, false, true);
    poly(P.white, [52, -66, 57, -69, 57, -63], true);
  }
  if (lv >= 3) {
    flag(20, -58, -68, P.gold, t, work);
    flag(77, -58, -68, P.blue, t, work);
  }
  return { f: [22, -28, 74, -8], h: lv >= 2 ? 72 : 60 };
}

function drawShell(cx, cy, r) {
  X.beginPath();
  X.moveTo(cx, cy);
  X.arc(cx, cy, r, -Math.PI * 0.9, -Math.PI * 0.1);
  X.closePath();
  X.fillStyle = C('#f4b49a');
  X.fill();
  X.stroke();
  for (let i = 1; i < 6; i++) {
    const a = -Math.PI * 0.9 + (Math.PI * 0.8 * i) / 6;
    line('#c97b62', 1.2, cx, cy, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
  }
  poly('#f4b49a', [cx - 4, cy + 3, cx + 4, cy + 3, cx + 2, cy - 1, cx - 2, cy - 1]);
}

function drawBar(b, lv, t, work) {
  // shell sign on a post
  rect(P.timberD, 18, -40, 3, 40);
  drawShell(19.5, -40, 13);
  // round kiosk
  const cx = 60, rx = 21;
  ell(P.cream, cx, -1, rx, 4);
  X.fillStyle = C(P.cream);
  X.fillRect(cx - rx, -30, rx * 2, 29);
  X.fillStyle = C(P.creamD);
  X.fillRect(cx + rx * 0.45, -30, rx * 0.55, 29);
  X.beginPath();
  X.moveTo(cx - rx, -30); X.lineTo(cx - rx, -1);
  X.moveTo(cx + rx, -30); X.lineTo(cx + rx, -1);
  X.stroke();
  rect(P.blue, cx - rx, -9, rx * 2, 3, true);
  win(cx - 15, -24, 24, 8);
  rect(P.timber, cx - 17, -16, 30, 2.5);
  // conical copper roof
  ell(P.copperD, cx, -30, 27, 4.5);
  poly(P.copper, [cx - 27, -30, cx + 27, -30, cx, -60]);
  poly(P.copperD, [cx + 6, -30, cx + 27, -30, cx, -60], true);
  for (const k of [-0.55, -0.15]) line(P.copperD, 1, cx, -58, cx + k * 27, -31);
  if (lv >= 2) {
    for (let i = 0; i < 9; i++) {
      X.beginPath();
      X.arc(cx - 24 + i * 6, -29, 3, 0, Math.PI);
      X.fillStyle = C(i % 2 ? P.white : P.red);
      X.fill();
      X.stroke();
    }
    for (const sx of [30, 88]) {
      rect(P.timberD, sx - 0.5, -8, 1.5, 8, true);
      rect(P.red, sx - 3, -10, 7, 2.5);
    }
  }
  ell(P.gold, cx, -61, 2.4, 2.4);
  if (lv >= 3) {
    flag(cx, -61, -72, P.red, t, work);
    bunting(20, -46, cx - 12, -50, 4, 5);
  }
  return { f: [cx - rx, -30, cx + rx, 0], h: lv >= 3 ? 72 : 62 };
}

function smokePuffs(x, y, t) {
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.45 + i / 4) % 1;
    const a = (1 - p) * 0.65;
    const r = 3 + p * 6;
    X.fillStyle = `rgba(206,206,212,${a.toFixed(3)})`;
    X.beginPath();
    X.arc(x + Math.sin(p * 5 + i) * 2.5 + p * 9, y - p * 26, r, 0, TAU);
    X.fill();
  }
}

function drawSmoke(b, lv, t, work) {
  if (lv >= 2) {
    // open smoking shed with racks of fish
    box(10, 30, 0, -24, P.timber, P.timberD, 5);
    rect(P.door, 13, -19, 14, 17);
    for (const fx of [16, 20, 24]) ell('#c98a3e', fx, -12, 1.4, 4.5, false, true);
    line(P.timberL, 1.5, 13, -17, 27, -17);
    poly(P.roofD, [8, -23, 33, -23, 33, -28, 10, -31]);
  }
  // chimney (behind the gable)
  rect(P.brickD, 50, -72, 11, 28);
  rect(P.brick, 48, -74, 15, 3);
  // narrow tall brick house
  box(32, 60, 0, -46, P.brick, P.brickD, 8);
  for (let yy = -6; yy > -46; yy -= 6) line(P.brickLine, 1, 33, yy, 59, yy);
  for (let yy = -3; yy > -46; yy -= 12) {
    line(P.brickLine, 1, 41, yy - 3, 41, yy + 3);
    line(P.brickLine, 1, 51, yy - 9, 51, yy - 3);
  }
  gable(32, 60, -46, 12, P.brick, P.roof, P.roofD, 8);
  rect(P.door, 38, -22, 12, 22);
  line('#4a4038', 1, 38, -16, 50, -16);
  line('#4a4038', 1, 38, -7, 50, -7);
  win(41, -38, 7, 7);
  win(52, -27, 5, 5);
  if (lv >= 3) {
    // barrels
    for (const [bx, by] of [[76, 0], [86, 0], [81, -11]]) {
      rect(P.timber, bx - 4.5, by - 11, 9, 11);
      line(P.timberD, 1, bx - 4.5, by - 4, bx + 4.5, by - 4);
      line(P.timberD, 1, bx - 4.5, by - 8, bx + 4.5, by - 8);
    }
    flag(62, -74, -84, P.gold, t, work);
  }
  if (work) smokePuffs(55, -78, t);
  return { f: [32, -46, 60, 0], h: 74 };
}

function steam(x, y, t, n) {
  X.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const p = (t * 0.7 + i / n) % 1;
    const a = (1 - p) * 0.85;
    X.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    X.lineWidth = 1.6 * LW;
    const sx = x + (i - (n - 1) / 2) * 3.5;
    const sy = y - p * 10;
    X.beginPath();
    X.moveTo(sx, sy);
    X.quadraticCurveTo(sx + 2.5, sy - 2.5, sx, sy - 5);
    X.stroke();
  }
  X.lineCap = 'butt';
  X.strokeStyle = OUT;
  X.lineWidth = LW;
}
function bowl(x, y) {
  X.beginPath();
  X.ellipse(x, y, 4.5, 3.5, 0, 0, Math.PI);
  X.closePath();
  X.fillStyle = C(P.white);
  X.fill();
  X.stroke();
}

function drawChowder(b, lv, t, work) {
  if (lv >= 3) {
    rect(P.brickD, 62, -72, 7, 14);
    rect(P.brick, 61, -73, 9, 2.5);
  }
  box(20, 72, 0, -44, P.cream, P.creamD, 8);
  // timber framing
  line(P.timberD, 2, 20, -22, 72, -22);
  line(P.timberD, 2, 21, -44, 21, 0);
  line(P.timberD, 2, 71, -44, 71, 0);
  hipRoof(20, 72, -44, 18, P.terra, P.terraD, 8, 8);
  for (const yy of [-49, -54, -59]) {
    const k = (yy + 44) / -18;
    line(P.terraD, 1, 17 + k * 11, yy, 75 - k * 11, yy);
  }
  win(26, -40, 9, 10);
  win(57, -40, 9, 10);
  win(26, -17, 10, 9);
  win(57, -17, 10, 9);
  rect(P.timberD, 41, -18, 10, 18);
  // big steaming-bowl sign
  ell(P.gold, 46, -32, 9.5, 9.5);
  ell(P.green, 46, -32, 7.5, 7.5, false, true);
  bowl(46, -32);
  line(P.white, 1.5, 41, -32, 51, -32);
  if (work) steam(46, -35, t, 3);
  else {
    line('rgba(255,255,255,0.8)', 1.4, 44, -36, 45, -39);
    line('rgba(255,255,255,0.8)', 1.4, 48, -36, 49, -39);
  }
  // benches and tables out front
  for (const [x0, x1] of [[8, 22], [76, 92]]) {
    rect(P.timberL, x0, -9, x1 - x0, 2.5);
    line(P.timberD, 1.5, x0 + 2, -7, x0 + 2, 0);
    line(P.timberD, 1.5, x1 - 2, -7, x1 - 2, 0);
    rect(P.timber, x0 - 1, -3.5, x1 - x0 + 2, 2);
    bowl((x0 + x1) / 2, -9);
    if (work) steam((x0 + x1) / 2, -12, t + x0 * 0.1, 2);
  }
  if (lv >= 2) {
    bunting(17, -43, 75, -43, 6, 10);
    ell(P.red, 18, -46, 2.2, 3);
  }
  if (lv >= 3) flag(30, -60, -72, P.blue, t, work);
  return { f: [20, -44, 72, 0], h: 72 };
}

function drawIce(b, lv, t, work) {
  const cx = 50;
  if (lv >= 2) {
    // vent cupola
    if (lv >= 3) flag(cx + 1, -50, -64, P.blue, t, work);
    rect(P.stoneD, cx - 4, -46, 9, 8);
    poly(P.roofD, [cx - 6, -46, cx + 7, -46, cx + 0.5, -52]);
  }
  // dome: dark side, then the lit front
  ell(P.stoneD, cx, 0, 35, 40, true);
  ell(P.stone, cx - 4, 0, 30, 38, true, true);
  for (const yy of [-10, -20, -30]) {
    const hw = 35 * Math.sqrt(1 - (yy / 40) * (yy / 40));
    line('#7d93a3', 1, cx - hw + 1, yy, cx + hw - 1, yy);
  }
  for (const [xx, yy] of [[26, -10], [40, -20], [62, -20], [34, -30], [56, -30], [72, -10]]) line('#7d93a3', 1, xx, yy, xx, yy + 10);
  // string course with icicles
  rect(P.stoneL, 18, -15, 64, 3);
  for (let xx = 20; xx < 81; xx += 4) {
    const len = 3 + ((xx / 4) % 3) * 1.5;
    poly(P.icicle, [xx, -12, xx + 2.6, -12, xx + 1.3, -12 + len], true);
  }
  // earth banks
  ell('#7a7d58', 14, 1, 13, 9, true);
  ell('#7a7d58', 86, 1, 13, 9, true);
  for (const gx of [8, 16, 84, 90]) line(P.weed, 1.4, gx, -5, gx + 1, -9);
  // heavy door porch
  box(39, 59, 0, -24, P.stoneL, '#7f95a4', 4);
  X.beginPath();
  X.moveTo(42, 0); X.lineTo(42, -14); X.arc(49, -14, 7, Math.PI, TAU); X.lineTo(56, 0);
  X.closePath();
  X.fillStyle = C('#3b4656');
  X.fill();
  X.stroke();
  line('#252d38', 1.5, 42, -11, 56, -11);
  line('#252d38', 1.5, 42, -5, 56, -5);
  ell(P.gold, 53, -8, 1.6, 1.6, false, true);
  for (let xx = 40; xx < 59; xx += 3.5) {
    const len = 3 + ((xx * 7) % 3);
    poly(P.icicle, [xx, -24, xx + 2.4, -24, xx + 1.2, -24 + len], true);
  }
  if (lv >= 3) {
    // block-ice stack
    for (const [bx, by] of [[76, 0], [85, 0], [80.5, -8]]) rect('#a9d4e6', bx, by - 8, 8, 8);
  }
  return { f: [39, -24, 59, 0], h: lv >= 3 ? 64 : lv >= 2 ? 52 : 40 };
}

function drawInn(b, lv, t, work) {
  rect(P.brickD, 64, -84, 7, 16);
  rect(P.brick, 63, -85, 9, 2.5);
  box(24, 76, 0, -60, P.white, P.whiteD, 8);
  line(P.whiteD, 1, 24, -20, 76, -20);
  line(P.whiteD, 1, 24, -40, 76, -40);
  hipRoof(24, 76, -60, 15, P.roof, P.roofD, 8, 8);
  // dormers
  for (const dx of [34, 56]) {
    rect(P.white, dx, -71, 10, 9);
    win(dx + 2.5, -69, 5, 6);
    poly(P.roof, [dx - 2, -70, dx + 12, -70, dx + 5, -77]);
  }
  for (const yy of [-55, -35]) for (const wx of [29, 45, 61]) win(wx, yy, 9, 10);
  win(29, -16, 9, 10);
  win(61, -16, 9, 10);
  rect('#355070', 45, -17, 10, 17);
  if (lv >= 2) {
    poly(P.red, [43, -17, 57, -17, 59, -21, 41, -21]);
    for (const wx of [29, 61]) {
      rect(P.timberD, wx - 1, -24.5, 11, 2.5);
      for (let i = 0; i < 3; i++) ell(i % 2 ? P.red : P.gold, wx + 1.5 + i * 3.5, -25.5, 1.6, 1.6, false, true);
    }
  }
  // hanging sign
  line(P.post, 2, 24, -46, 10, -46);
  line('#1b2230', 1, 11.5, -46, 11.5, -42);
  line('#1b2230', 1, 20.5, -46, 20.5, -42);
  rect(P.navy, 9, -42, 14, 12);
  X.strokeStyle = C(P.gold);
  X.lineWidth = 1.5 * LW;
  X.beginPath();
  X.moveTo(11, -35); X.quadraticCurveTo(13.5, -39, 16, -35); X.quadraticCurveTo(18.5, -31, 21, -35);
  X.stroke();
  X.strokeStyle = OUT;
  X.lineWidth = LW;
  if (lv >= 3) {
    flag(27, -62, -84, P.red, t, work);
    bunting(24, -59, 76, -59, 6, 10);
  }
  return { f: [24, -60, 76, 0], h: 84 };
}

function drawLight(b, lv, t, work) {
  const top = lv >= 3 ? -100 : lv >= 2 ? -92 : -84;
  const yg = top + 26;
  const cx = 68;
  const hw = (y) => 13 - 5 * (y / yg);
  // keeper's cottage
  rect(P.brickD, 18, -38, 5, 10);
  box(12, 44, 0, -22, P.white, P.whiteD, 6);
  hipRoof(12, 44, -22, 11, P.roof, P.roofD, 6, 6);
  rect(P.blue, 17, -15, 7, 15);
  win(30, -16, 8, 8);
  if (lv >= 2) {
    // lean-to porch
    poly(P.timberD, [8, 0, 12, 0, 12, -14, 8, -11]);
    poly(P.roofD, [7, -11, 13, -15, 13, -13, 7, -9]);
  }
  // striped tower
  const nb = 4 + lv;
  for (let i = 0; i < nb; i++) {
    const ya = (yg * i) / nb, yb = (yg * (i + 1)) / nb;
    poly(i % 2 ? P.white : P.red, [cx - hw(ya), ya, cx + hw(ya), ya, cx + hw(yb), yb, cx - hw(yb), yb], true);
  }
  X.fillStyle = 'rgba(27,34,48,0.2)';
  X.beginPath();
  X.moveTo(cx + 4, 0); X.lineTo(cx + hw(0), 0); X.lineTo(cx + hw(yg), yg); X.lineTo(cx + 2.5, yg);
  X.closePath();
  X.fill();
  X.beginPath();
  X.moveTo(cx - hw(0), 0); X.lineTo(cx + hw(0), 0); X.lineTo(cx + hw(yg), yg); X.lineTo(cx - hw(yg), yg);
  X.closePath();
  X.stroke();
  X.beginPath();
  X.moveTo(cx - 4, 0); X.lineTo(cx - 4, -9); X.arc(cx, -9, 4, Math.PI, TAU); X.lineTo(cx + 4, 0);
  X.closePath();
  X.fillStyle = C(P.door);
  X.fill();
  win(cx - 1.5, yg * 0.5 - 3, 3, 6);
  // lamp room
  const lit = work || NIGHT > 0.05;
  if (lit && NIGHT > 0.05) glow(cx, yg - 9, 15, (work ? 0.9 : 0.5) * NIGHT);
  X.fillStyle = lit ? mixHex('#ffe39a', '#fff3c4', NIGHT) : C('#7f97a8');
  X.fillRect(cx - 7, yg - 14, 14, 11);
  X.strokeRect(cx - 7, yg - 14, 14, 11);
  if (work) {
    const lx = cx + Math.sin(t * 2.4) * 5.5;
    X.fillStyle = 'rgba(255,255,255,0.95)';
    X.fillRect(lx - 1.5, yg - 13, 3, 9);
  }
  line('#1b2230', 1, cx - 2.5, yg - 14, cx - 2.5, yg - 3);
  line('#1b2230', 1, cx + 2.5, yg - 14, cx + 2.5, yg - 3);
  // gallery
  rect('#2e3440', cx - 13, yg - 3, 26, 3);
  line('#2e3440', 1, cx - 12, yg - 8, cx + 12, yg - 8);
  for (let xx = cx - 12; xx <= cx + 12; xx += 4) line('#2e3440', 1, xx, yg - 8, xx, yg - 3);
  // cap
  ell(P.red, cx, yg - 14, 9, 8, true);
  line('#2e3440', 1.5, cx, yg - 22, cx, top);
  if (lv >= 3) poly(P.gold, [cx, top, cx + 7, top + 2, cx, top + 4]);
  if (lv >= 3) bunting(28, -32, cx - 11, yg - 4, 6, 8);
  // the beam
  if (NIGHT > 0.02) {
    const a = t * 0.8;
    const c = Math.cos(a);
    const dir = c >= 0 ? 1 : -1;
    const len = 40 + 220 * Math.abs(c);
    const al = NIGHT * (work ? 0.75 : 0.3) * (0.35 + 0.65 * Math.abs(c));
    X.globalCompositeOperation = 'lighter';
    X.fillStyle = `rgba(255,215,90,${(al * 0.8).toFixed(3)})`;
    X.beginPath();
    X.moveTo(cx, yg - 9);
    X.lineTo(cx + dir * len, yg - 9 - 16);
    X.lineTo(cx + dir * len, yg - 9 + 16);
    X.closePath();
    X.fill();
    X.globalCompositeOperation = 'source-over';
  }
  return { f: [cx - 12, yg * 0.6, cx + 12, 0], h: -top };
}

function drawGeneric() {
  box(20, 72, 0, -36, P.timber, P.timberD, 8);
  gable(20, 72, -36, 14, P.timber, P.roof, P.roofD, 8);
  return { f: [20, -36, 72, 0], h: 50 };
}

const DRAW = {
  net: drawNet, bed: drawBed, pan: drawPan, pier: drawPier, stall: drawStall, bar: drawBar,
  smoke: drawSmoke, chowder: drawChowder, ice: drawIce, inn: drawInn, light: drawLight,
};
/** Rough silhouette height of each type at level 1, for icon framing. */
const ICON_H = { net: 62, bed: 46, pan: 34, pier: 66, stall: 58, bar: 62, smoke: 74, chowder: 66, ice: 40, inn: 84, light: 84 };

// ---------------------------------------------------------------- shared overlays

function stilts() {
  const xs = [13, 37, 61, 85];
  for (let i = 0; i < xs.length - 1; i++) {
    line(P.timber, 1.6, xs[i] + 1, -14, xs[i + 1] + 1, -2);
    line(P.timber, 1.6, xs[i] + 1, -2, xs[i + 1] + 1, -14);
  }
  for (const px of xs) rect(P.timberD, px - 1, -16, 4, 16);
  rect(P.timberD, 9, -17, 82, 3);
}

function damage(f, cond) {
  const [x0, y0, x1, y1] = f;
  const w = x1 - x0, h = y1 - y0;
  // tidemark
  const ty = y1 - Math.min(10, h * 0.45);
  X.fillStyle = 'rgba(70,84,52,0.3)';
  X.fillRect(x0, ty, w, y1 - ty);
  line('rgba(92,108,64,0.85)', 1.6, x0, ty, x1, ty);
  // missing plank and a crack
  const mx = x0 + w * 0.62;
  X.fillStyle = '#141820';
  X.fillRect(mx, y0 + h * 0.22, 3.5, h * 0.32);
  line(P.timberL, 2, mx - 2, y0 + h * 0.6, mx + 6, y0 + h * 0.48);
  line('rgba(20,24,32,0.8)', 1, x0 + w * 0.2, y0 + 2, x0 + w * 0.28, y0 + h * 0.3);
  // weeds
  for (const gx of [x0 + 2, x0 + w * 0.45, x1 - 4]) {
    poly('#5d7a3a', [gx, y1, gx + 1.5, y1 - 6, gx + 3, y1], true);
    poly('#4d6a30', [gx + 2, y1, gx + 4.5, y1 - 4.5, gx + 5, y1], true);
  }
  if (cond < 0.3) {
    X.fillStyle = '#141820';
    X.fillRect(x0 + w * 0.25, y0 + h * 0.55, 3, h * 0.3);
  }
}

function badge(lv) {
  const w = 4 + lv * 5;
  X.fillStyle = 'rgba(27,34,48,0.85)';
  rrectPath(92 - w, -9, w, 7, 3);
  X.fill();
  X.fillStyle = '#f2c14e';
  for (let i = 0; i < lv; i++) {
    X.beginPath();
    X.arc(92 - w + 4.5 + i * 5, -5.5, 1.7, 0, TAU);
    X.fill();
  }
}

// ---------------------------------------------------------------- public API

/**
 * Draw one building in its slot.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{type:string, level?:number, stilts?:boolean, condition?:number, working?:boolean, water?:string, store?:number}} b
 * @param {number} x slot left edge (slot is 100 px wide)
 * @param {number} y ground line
 * @param {{t?:number, night?:number, selected?:boolean, ghost?:boolean}} [opts]
 */
export function drawBuilding(ctx, b, x, y, opts = {}) {
  const t = opts.t || 0;
  const lv = Math.max(1, Math.min(3, b.level | 0 || 1));
  const cond = b.condition == null ? 1 : b.condition;
  X = ctx;
  LW = 1;
  NIGHT = Math.max(0, Math.min(1, opts.night || 0));
  DK = cond < 0.6 ? Math.round((0.18 + (0.6 - cond) * 0.45) * 20) / 20 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (opts.ghost) ctx.globalAlpha = 0.45;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = LW;
  ctx.lineJoin = 'round';
  const lift = b.stilts ? 16 : 0;
  if (lift) stilts();
  ctx.translate(0, -lift);
  const fn = DRAW[b.type] || drawGeneric;
  const r = fn(b, lv, t, !!b.working);
  if (DK > 0) damage(r.f, cond);
  ctx.translate(0, lift);
  badge(lv);
  if (opts.selected) {
    const top = -(r.h + lift + 5);
    const pulse = 0.3 + 0.15 * Math.sin(t * 4);
    rrectPath(4, top, 92, -top + 5, 7);
    ctx.strokeStyle = `rgba(242,193,78,${pulse.toFixed(3)})`;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  DK = 0;
  NIGHT = 0;
  X = null;
}

/**
 * Draw a compact build-menu icon of a building type, centred at cx, cy, about size px across.
 */
export function drawBuildingIcon(ctx, type, cx, cy, size) {
  const h = ICON_H[type] || 50;
  const s = size / Math.max(86, h + 4);
  X = ctx;
  LW = 1 / s;
  NIGHT = 0;
  DK = 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.translate(-50, h / 2);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = LW;
  ctx.lineJoin = 'round';
  const fn = DRAW[type] || drawGeneric;
  fn({ type, level: 1, store: 60, condition: 1, working: false }, 1, 0, false);
  ctx.restore();
  ctx.globalAlpha = 1;
  LW = 1;
  X = null;
}
