// The tide: two high waters a day (a 12.42-hour period, so high water comes about 50 minutes later each
// day), a range that swells to springs on days 8 and 22 of each moon and shrinks to neaps between, and
// any surge the almanac's events add around high water. Times are absolute game minutes from the charter.

import { DAY_MINUTES, ROWS, WET_DEPTH } from '../config.js';

export const TIDE_PERIOD = 745.2;
const MEAN = 2.5;
const RANGE_MID = 1.45;
const RANGE_SWING = 0.95;
/** The first high water of the charter, in minutes after midnight on day 0. */
const FIRST_HIGH = 13 * 60 + 40;
const HALF_MOON = 14;
/** A charter opens at neaps, a gentle week; springs fall on days 8 and 22 of each moon. */
export const SPRING_DAY = 7;

/** Amplitude (half the range) in metres on a fractional day count: largest at springs (day 7, 21, 35 …). */
export function amplitude(absDay) {
  return RANGE_MID + RANGE_SWING * Math.cos((2 * Math.PI * (absDay - SPRING_DAY)) / HALF_MOON);
}

/**
 * Water height in metres at absolute minute `t`. `surgeOf(day)` gives that day's surge in metres; the surge
 * swells around each high water and mostly drains away at low water.
 */
export function tideHeight(t, surgeOf) {
  const absDay = t / DAY_MINUTES;
  const phase = (2 * Math.PI * (t - FIRST_HIGH)) / TIDE_PERIOD;
  const wave = Math.cos(phase);
  const surge = surgeOf ? surgeOf(Math.floor(absDay)) : 0;
  return MEAN + amplitude(absDay) * wave + surge * (0.35 + 0.65 * Math.max(0, wave));
}

/** The day's high and low waters as [{ minute, height, high }], minute counted from that day's midnight. */
export function turningPoints(day, surgeOf) {
  const points = [];
  const start = day * DAY_MINUTES;
  // A high water falls where the phase is a whole number of periods; a low water half a period on.
  const first = Math.ceil((start - FIRST_HIGH) / (TIDE_PERIOD / 2));
  for (let k = first; ; k += 1) {
    const t = FIRST_HIGH + (k * TIDE_PERIOD) / 2;
    if (t >= start + DAY_MINUTES) break;
    points.push({ minute: Math.round(t - start), height: tideHeight(t, surgeOf), high: k % 2 === 0 });
  }
  return points;
}

/** The highest water of a day: what the almanac prints and what decides who floods. */
export function dayHighWater(day, surgeOf) {
  let best = { minute: 0, height: -Infinity };
  for (const point of turningPoints(day, surgeOf)) if (point.high && point.height > best.height) best = point;
  return best;
}

/** Spring, neap or between, by the moon's age on that day. */
export function tideKind(day) {
  const a = amplitude(day);
  if (a > RANGE_MID + RANGE_SWING * 0.7) return 'Spring tide';
  if (a < RANGE_MID - RANGE_SWING * 0.7) return 'Neap tide';
  const growing = amplitude(day + 1) > a;
  return growing ? 'Springs coming' : 'Neaps coming';
}

/** The moon's age in days, 0 to 27: 0 is new moon (springs), 14 full (springs again). */
export function moonAge(day) {
  return (((day - SPRING_DAY) % 28) + 28) % 28;
}

/**
 * Share of the next `days` days a floor height stays dry (water below floor + wet margin), sampled
 * hourly from the almanac's tide. Build mode prints it on every plot.
 */
export function dryShare(floor, fromMinute, days, surgeOf) {
  let dry = 0;
  let n = 0;
  for (let t = fromMinute; t < fromMinute + days * DAY_MINUTES; t += 60) {
    if (tideHeight(t, surgeOf) < floor + WET_DEPTH) dry += 1;
    n += 1;
  }
  return dry / n;
}

/**
 * The tideline: the lowest terrace that is dry (water below its floor plus the wet margin). It is where the
 * crowd forms. Returns 6 when every terrace is under water.
 */
export function tidelineRow(height) {
  for (let r = 0; r < ROWS.length; r += 1) if (height < ROWS[r].floor + WET_DEPTH) return r;
  return ROWS.length;
}

/** Whether the water is rising at minute `t`. */
export function rising(t, surgeOf) {
  return tideHeight(t + 5, surgeOf) > tideHeight(t, surgeOf);
}
