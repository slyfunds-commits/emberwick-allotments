// Seasons and weather: a 28-day year (7 days a season), season-locked crops,
// and rain that waters every bed for free. Weather is a pure function of the
// day and the run seed, so a screenshot scene always gets the same sky.
// Rain is the free decision point: a rainy day is a day the can stays home.
import { DAYS_PER_SEASON, SEASONS } from './config.js';

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Deterministic weather: about one day in four rains, same seed, same rain. */
export function weatherFor(day, seed) {
  let a = (seed ^ Math.imul(day, 7919)) | 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const roll = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return roll < 0.25 ? 'rain' : 'sun';
}

export function forecastText(weather) {
  return weather === 'rain' ? 'Rain — no watering needed!' : 'Sunny — water your beds';
}

/** Soil moisture carried overnight: rain soaks everything; dry soil halves. */
export function moistureAfterNight(moisture, rained) {
  return rained ? 1 : moisture * 0.5;
}
