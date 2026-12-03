// The Harbour Almanac: each day's weather and the events it prints ahead. Every dawn it rolls the dice
// for a new event, which starts `notice` days later, so floods and fairs can be planned for. It answers
// what is in force on a given day: the surge, the multipliers and the ban.

import { EVENTS, EVENT_DAILY_CHANCE, MAX_ACTIVE_EVENTS } from '../data/events.js';
import { FIRST_NAMES, LAST_NAMES, PLACES, SHIPS, WEATHER } from '../data/names.js';

/** A fresh almanac with the first days' weather drawn. */
export function createAlmanac(rng) {
  const almanac = { weather: [], events: [], nextId: 1 };
  for (let day = 0; day < 4; day += 1) almanac.weather.push(drawWeather(rng));
  return almanac;
}

function drawWeather(rng) {
  let total = 0;
  for (const w of WEATHER) total += w.weight;
  let roll = rng() * total;
  for (const w of WEATHER) {
    roll -= w.weight;
    if (roll < 0) return w.id;
  }
  return 'fair';
}

/** The weather row for a day; the almanac knows three days ahead. */
export function weatherOn(almanac, day) {
  const id = almanac.weather[Math.min(day, almanac.weather.length - 1)];
  return WEATHER.find((w) => w.id === id) ?? WEATHER[0];
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? key));
}

/** Schedule one event of the given id to start on `start`; returns the scheduled entry. */
export function scheduleEvent(almanac, rng, id, start, today) {
  const spec = EVENTS.find((e) => e.id === id);
  const values = {
    place: rng.pick(PLACES),
    ship: rng.pick(SHIPS),
    name: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`,
    cash: spec.fx.cash ?? 0,
  };
  const entry = {
    uid: almanac.nextId++,
    id,
    title: fill(spec.title, values),
    text: fill(spec.text, values),
    tone: spec.tone,
    fx: spec.fx,
    start,
    end: start + spec.days - 1,
    printed: today,
    fired: false,
  };
  almanac.events.push(entry);
  return entry;
}

/** At dawn: draw tomorrow+3's weather, maybe print a new event, and drop events long past. */
export function almanacDawn(almanac, rng, day) {
  while (almanac.weather.length < day + 4) almanac.weather.push(drawWeather(rng));
  almanac.events = almanac.events.filter((e) => e.end >= day - 6);
  const upcoming = almanac.events.filter((e) => e.end >= day).length;
  if (day < 2 || upcoming >= MAX_ACTIVE_EVENTS || !rng.chance(EVENT_DAILY_CHANCE)) return null;
  let total = 0;
  for (const e of EVENTS) total += e.weight;
  let roll = rng() * total;
  let spec = EVENTS[0];
  for (const e of EVENTS) {
    roll -= e.weight;
    if (roll < 0) {
      spec = e;
      break;
    }
  }
  if (almanac.events.some((e) => e.id === spec.id && e.end >= day)) return null;
  return scheduleEvent(almanac, rng, spec.id, day + spec.notice, day);
}

/** Events in force on a day. */
export function activeOn(almanac, day) {
  return almanac.events.filter((e) => e.start <= day && e.end >= day);
}

/** Events printed but not yet begun, soonest first. */
export function upcomingAfter(almanac, day) {
  return almanac.events.filter((e) => e.start > day).sort((a, b) => a.start - b.start);
}

/** The surge in metres on a day: what the tide adds to high water. */
export function surgeOn(almanac, day) {
  let surge = 0;
  for (const e of activeOn(almanac, day)) surge += e.fx.surge ?? 0;
  return surge;
}

/** The product of one multiplier across the day's events (1 when none sets it). */
export function factorOn(almanac, day, key) {
  let f = 1;
  for (const e of activeOn(almanac, day)) if (typeof e.fx[key] === 'number') f *= e.fx[key];
  return f;
}

/** The Exchange multiplier for one good on a day. */
export function boardFactorOn(almanac, day, good) {
  let f = 1;
  for (const e of activeOn(almanac, day)) if (e.fx.board && e.fx.board[good]) f *= e.fx.board[good];
  return f;
}

/** The ware banned today, if any. */
export function banOn(almanac, day) {
  for (const e of activeOn(almanac, day)) if (e.fx.ban) return e.fx.ban;
  return null;
}
