// Weather in Sunpatch Acres: one kind per day, rolled a whole
// season at a time so the calendar can show the week ahead.
// Rain soaks the beds for free; heat and sun dry them out; storms
// can flatten young sprouts and frost nips summer crops.

import { SEASONS } from './tuning.js';

export const WEATHER = {
  sun:   { id: 'sun',   label: 'Sunny',    icon: 'sun',   soak: -14, note: 'Beds dry out faster today.' },
  cloud: { id: 'cloud', label: 'Cloudy',   icon: 'cloud', soak: -4,  note: 'A mild, grey day.' },
  rain:  { id: 'rain',  label: 'Rain',     icon: 'rain',  soak: 55,  note: 'Rain soaks every bed. Free watering!' },
  storm: { id: 'storm', label: 'Storm',    icon: 'storm', soak: 40,  note: 'Storm! Sprouts may be flattened.' },
  heat:  { id: 'heat',  label: 'Heatwave', icon: 'heat',  soak: -26, note: 'Scorching. Water everything twice over.' },
  frost: { id: 'frost', label: 'Frost',    icon: 'frost', soak: -8,  note: 'A sharp frost nips at tender leaves.' },
};

// Weighted draw table per season: repeat an id to make it likelier.
const SEASON_TABLES = {
  spring: ['sun', 'sun', 'cloud', 'cloud', 'rain', 'rain', 'storm'],
  summer: ['sun', 'sun', 'sun', 'heat', 'heat', 'cloud', 'rain'],
  autumn: ['cloud', 'cloud', 'sun', 'rain', 'rain', 'storm', 'frost'],
  winter: ['frost', 'frost', 'cloud', 'cloud', 'sun', 'rain', 'storm'],
};

export function rollWeek(rng, seasonIndex) {
  const table = SEASON_TABLES[SEASONS[seasonIndex].id];
  const week = [];
  for (let day = 0; day < 7; day++) week.push(WEATHER[rng.pick(table)]);
  return week;
}
