// Sunpatch Acres — the three photographed scenes (?shot= modes).
// Each scene plants a deterministic garden from a seed, so the cover,
// planting and harvest screenshots always show the same day.

import { ECONOMY } from './tuning.js';
import { makeRng } from './rng.js';
import { rollWeek } from './weather.js';
import { newBed, sow } from './plots.js';

function resetBeds(state) {
  state.beds = [];
  for (let i = 0; i < ECONOMY.plots; i++) state.beds.push(newBed(i));
}

function place(state, index, cropId, growth, moisture, aphids) {
  const bed = state.beds[index];
  sow(bed, cropId);
  bed.growth = growth;
  bed.moisture = moisture;
  bed.aphids = !!aphids;
}

export function setupScene(state, name, seed) {
  const rng = makeRng(seed || 1);
  resetBeds(state);
  state.overlay = null;
  state.overlayData = null;
  state.log = [];

  if (name === 'start') {
    // 2-planting: spring sowing, first seeds in the ground.
    state.seasonIdx = 0;
    state.day = 1;
    state.forecast = rollWeek(rng, 'spring');
    state.forecast[0] = 'sunny';
    place(state, 0, 'turnip', 0, 72, false);
    place(state, 1, 'turnip', 1, 70, false);
    place(state, 2, 'turnip', 0, 68, false);
    place(state, 5, 'tomato', 0, 66, false);
    state.purse.coins = 39;
    state.purse.seeds = { turnip: 2, tomato: 3, sunmelon: 2, pumpkin: 2, frostberry: 1 };
    state.purse.basket = { turnip: 0, tomato: 0, sunmelon: 0, pumpkin: 0, frostberry: 0 };
    state.can = ECONOMY.canMax;
    state.gardener = { x: 330, y: 742, pose: 'idle' };
    state.log.push('Spring, day 1 — the first seeds are in.');
    return;
  }

  if (name === 'end') {
    // 3-harvest: autumn, ripe pumpkins under the season summary.
    state.seasonIdx = 2;
    state.day = 10;
    state.forecast = rollWeek(rng, 'autumn');
    state.forecast[0] = 'sunny';
    const spots = [0, 1, 2, 5, 6, 7, 10, 11, 15];
    for (const i of spots) place(state, i, 'pumpkin', 5, rng.rangeInt(45, 75), false);
    place(state, 3, 'tomato', 4, 60, false);
    place(state, 8, 'tomato', 4, 55, false);
    place(state, 12, 'sunmelon', 5, 50, false);
    state.purse.coins = 148;
    state.purse.basket = { turnip: 0, tomato: 2, sunmelon: 1, pumpkin: 4, frostberry: 0 };
    state.ledger.autumn.have = 3;
    state.ledger.autumn.done = true;
    state.ledger.autumn.paid = true;
    state.can = 9;
    state.gardener = { x: 330, y: 742, pose: 'idle' };
    state.overlay = 'summary';
    state.overlayData = {
      seasonName: 'Autumn',
      harvested: 11,
      earned: 96,
      contractDone: true,
      reward: 35,
      nextSeason: 'Winter',
    };
    state.log.push('Autumn ends with pumpkins piled high.');
    return;
  }

  // Default: 'play' — 1-cover: a summer garden mid-growth, aphids on
  // one bed, the gardener watering.
  state.seasonIdx = 1;
  state.day = 6;
  state.forecast = rollWeek(rng, 'summer');
  state.forecast[0] = 'sunny';
  place(state, 0, 'tomato', 3, 80, false);
  place(state, 1, 'tomato', 4, 85, false);
  place(state, 2, 'sunmelon', 3, 70, false);
  place(state, 3, 'sunmelon', 5, 90, false);
  place(state, 4, 'turnip', 3, 65, false);
  place(state, 5, 'pumpkin', 1, 60, false);
  place(state, 6, 'pumpkin', 2, 55, false);
  place(state, 7, 'frostberry', 2, 75, false);
  place(state, 8, 'tomato', 2, 48, true);
  place(state, 9, 'turnip', 1, 62, false);
  place(state, 10, 'sunmelon', 2, 58, false);
  place(state, 11, 'tomato', 3, 72, false);
  state.purse.coins = 87;
  state.purse.seeds = { turnip: 3, tomato: 2, sunmelon: 1, pumpkin: 2, frostberry: 1 };
  state.purse.basket = { turnip: 1, tomato: 2, sunmelon: 0, pumpkin: 0, frostberry: 0 };
  state.ledger.summer.have = 2;
  state.can = 8;
  state.gardener = { x: 470, y: 742, pose: 'water' };
  state.log.push('Summer, day 6 — water the thirsty beds, mind the aphids.');
}
