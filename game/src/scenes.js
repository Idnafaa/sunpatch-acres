// Fixed scenes for the entry screenshots, reached with
// ?shot=start|play|end (see shots.json). Each scene arranges real
// game state — beds, purse, calendar, contract — and the ordinary
// renderer draws it, so a screenshot can never show something the
// game itself cannot do.

import { CROPS } from './tuning.js';
import { WEATHER } from './weather.js';
import { openContract } from './purse.js';

function fillBed(state, index, cropId, growth, moisture, extra = {}) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.growth = growth;
  bed.moisture = moisture;
  Object.assign(bed, extra);
}

function weekOf(...ids) {
  return ids.map((id) => WEATHER[id]);
}

export function applyShotScene(state, ui, name) {
  if (name === 'start') {
    // Spring, day 2: the first beds are sown, stages from seed to leafy.
    state.seasonIndex = 0;
    state.dayInSeason = 1;
    state.weatherWeek = weekOf('sun', 'cloud', 'rain', 'sun', 'cloud', 'sun', 'rain');
    openContract(state.purse, 0);
    fillBed(state, 0, 'turnip', 0, 80);
    fillBed(state, 1, 'turnip', 1.2, 65);
    fillBed(state, 2, 'turnip', 2.4, 45);
    fillBed(state, 5, 'tomato', 0.6, 70);
    fillBed(state, 6, 'tomato', 1.8, 38);
    fillBed(state, 7, 'turnip', 3, 58); // first ripe turnip
    fillBed(state, 11, 'sunmelon', 0, 72);
    state.tool = 'water';
    state.canCharges = 9;
    ui.gardenerBed = 6;
    state.notes = [
      'Welcome to Sunpatch Acres! Sow seeds, keep beds',
      'watered, and pick crops when they glow gold.',
      'Spring is here! Contract: harvest 5 × Turnip for 25c.',
      'Sowed Turnip. Keep its soil moist!',
      'Sowed Tomato. Keep its soil moist!',
      '— Spring day 2: Cloudy. A mild, grey day.',
    ];
  } else if (name === 'play') {
    // Summer, day 4: a garden in full swing — every stage on show,
    // aphids on one bed, the basket filling, the contract nearly done.
    state.seasonIndex = 1;
    state.dayInSeason = 3;
    state.weatherWeek = weekOf('sun', 'sun', 'heat', 'sun', 'cloud', 'rain', 'sun');
    openContract(state.purse, 1);
    state.purse.contract.done = 4;
    state.purse.coins = 86;
    state.purse.earnedAllTime = 132;
    state.purse.seeds = { turnip: 2, tomato: 4, sunmelon: 3, pumpkin: 1, frostberry: 0 };
    state.purse.basket = { turnip: 2, tomato: 3, sunmelon: 0, pumpkin: 0, frostberry: 0 };
    fillBed(state, 0, 'tomato', 5, 62);            // ripe
    fillBed(state, 1, 'tomato', 3.6, 48);
    fillBed(state, 2, 'sunmelon', 6, 70);          // ripe
    fillBed(state, 3, 'sunmelon', 2.2, 30);
    fillBed(state, 4, 'pumpkin', 1.2, 55);
    fillBed(state, 5, 'tomato', 4.4, 26, { aphids: true });
    fillBed(state, 6, 'turnip', 3, 66);            // ripe
    fillBed(state, 7, 'turnip', 0, 82);
    fillBed(state, 8, 'sunmelon', 4.5, 52, { fed: true });
    fillBed(state, 10, 'tomato', 0.8, 44);
    fillBed(state, 12, 'pumpkin', 3.1, 36);
    fillBed(state, 13, 'frostberry', 1.5, 58);
    state.tool = 'water';
    state.canCharges = 7;
    ui.gardenerBed = 5;
    ui.lastWaterAt = performance.now();
    state.notes = [
      'Summer is here! Contract: harvest 6 × Tomato for 45c.',
      'Picked a Tomato — contract 3/6.',
      'Sold the basket at the stall for 58c.',
      'Picked a Tomato — contract 4/6.',
      'Aphids moved onto a Tomato — spray it soon!',
      '— Summer day 4: Sunny. Beds dry out faster today.',
    ];
  } else if (name === 'end') {
    // Autumn, day 6: pumpkins ripe, the contract paid, and the season
    // summary card over the garden — the year's score on show.
    state.seasonIndex = 2;
    state.dayInSeason = 5;
    state.weatherWeek = weekOf('cloud', 'sun', 'rain', 'cloud', 'sun', 'cloud', 'frost');
    openContract(state.purse, 2);
    state.purse.contract.done = 4;
    state.purse.contract.paid = true;
    state.purse.coins = 214;
    state.purse.earnedAllTime = 268;
    state.purse.seeds = { turnip: 1, tomato: 2, sunmelon: 0, pumpkin: 2, frostberry: 4 };
    state.purse.basket = { turnip: 0, tomato: 4, sunmelon: 2, pumpkin: 3, frostberry: 0 };
    fillBed(state, 0, 'pumpkin', 8, 60);           // ripe
    fillBed(state, 1, 'pumpkin', 8, 52);           // ripe
    fillBed(state, 2, 'tomato', 5, 66);            // ripe
    fillBed(state, 3, 'pumpkin', 5.8, 44);
    fillBed(state, 5, 'sunmelon', 6, 58);          // ripe
    fillBed(state, 6, 'pumpkin', 3.4, 38);
    fillBed(state, 7, 'frostberry', 2.0, 62);
    fillBed(state, 8, 'tomato', 2.6, 30);
    fillBed(state, 11, 'pumpkin', 8, 55);          // ripe
    fillBed(state, 12, 'frostberry', 0.4, 70);
    state.seasonHarvested = 17;
    state.tool = 'harvest';
    ui.gardenerBed = 1;
    state.notes = [
      'Autumn is here! Contract: harvest 4 × Pumpkin for 55c.',
      'Picked a Pumpkin — contract 4/4.',
      'Contract complete! +55c bonus.',
      'Sold the basket at the stall for 96c.',
      '— Autumn day 6: Cloudy. A mild, grey day.',
    ];
    state.overlay = {
      title: 'Autumn Bounty!',
      lines: [
        'Harvested this season: 17 crops',
        'Coins earned: 121c   ·   Purse: 214c',
        'Contract: complete (+55c)',
        'Lifetime score: 268',
        'Winter is coming — frostberries thrive in the cold.',
      ],
      button: 'Begin Winter',
    };
  }
}
