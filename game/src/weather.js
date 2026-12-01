// Sunpatch Acres — the week ahead.
// The forecast is rolled seven days out and shown on the season calendar,
// so the player can plan watering and planting around rain and frost.

import { WEATHER, WEATHER_KINDS, WEATHER_WEIGHTS } from './tuning.js';

// Roll one day of weather for a season.
export function rollDay(rng, seasonId) {
  const weights = WEATHER_WEIGHTS[seasonId] || WEATHER_WEIGHTS.spring;
  return rng.weighted(WEATHER_KINDS, weights);
}

// Roll a full seven-day forecast.
export function rollWeek(rng, seasonId) {
  const week = [];
  for (let i = 0; i < 7; i++) week.push(rollDay(rng, seasonId));
  return week;
}

// What a day's weather does to a bed's moisture: multiplier on the
// crop's daily thirst. Rain skips the drain entirely (the caller soaks
// the beds instead).
export function drainFactor(kind) {
  return WEATHER[kind].drain;
}

// Does a crop keep growing on this kind of day? Frost stalls everything
// except frostberry, which the caller exempts.
export function growthAllowed(kind, cropId) {
  if (kind === 'frost' && cropId !== 'frostberry') return false;
  return WEATHER[kind].grows;
}

export function weatherLabel(kind) {
  return WEATHER[kind].label;
}

// True when the sky waters the beds by itself.
export function isWet(kind) {
  return WEATHER[kind].rain;
}

// Short glyph key drawn next to the forecast row (a plain shape, no font).
export function weatherGlyph(kind) {
  if (kind === 'rain') return 'rain';
  if (kind === 'heat') return 'heat';
  if (kind === 'storm') return 'storm';
  if (kind === 'frost') return 'frost';
  return 'sun';
}
