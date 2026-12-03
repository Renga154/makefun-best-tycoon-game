// Seeded randomness for the simulation: the same seed always plays the same tides, events, crowds and
// names, so a screenshot scene is a real game played forward. Nothing in the simulation calls Math.random.

/** A small, fast 32-bit generator (mulberry32). Returns a function giving floats in [0, 1). */
export function createRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.state = () => a;
  next.restore = (value) => {
    a = value >>> 0;
  };
  return next;
}

/** A stable hash of a string and numbers, for per-thing variety (a boat's colour, a walker's hat). */
export function hash(...parts) {
  let h = 2166136261;
  const text = parts.join('|');
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
