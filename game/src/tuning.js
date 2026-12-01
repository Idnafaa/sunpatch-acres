// Sunpatch Acres — shared tuning: crops, seasons, economy, layout.
// One place holds every number the rest of the game reads, so balancing
// the game means editing this file and nothing else.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 10, sky: ['#cdeeb0', '#f2fbe4'], soil: '#8a5a33', leaf: '#69b455' },
  { id: 'summer', name: 'Summer', days: 10, sky: ['#ffe9a8', '#fff6d8'], soil: '#7d4f2c', leaf: '#4e9b3f' },
  { id: 'autumn', name: 'Autumn', days: 10, sky: ['#ffd9a0', '#ffedd0'], soil: '#6f4526', leaf: '#c97b2e' },
  { id: 'winter', name: 'Winter', days: 10, sky: ['#dfeefc', '#f4f9ff'], soil: '#5f4128', leaf: '#7fae8e' },
];

export const CROPS = {
  turnip: {
    name: 'Turnip', days: 3, thirst: 20, seedCost: 4, base: 12, bonus: 5, fav: 'spring',
    sprout: '#8ed081', bush: '#4e9b3f', fruit: '#f3ead8', fruitAlt: '#b678c2',
    blurb: 'Quick and humble. Loves spring.',
  },
  tomato: {
    name: 'Tomato', days: 4, thirst: 30, seedCost: 7, base: 18, bonus: 7, fav: 'summer',
    sprout: '#7cc46a', bush: '#3f8a37', fruit: '#e23b2e', fruitAlt: '#f2762e',
    blurb: 'Steady yielder for hot days.',
  },
  sunmelon: {
    name: 'Sunmelon', days: 5, thirst: 40, seedCost: 10, base: 26, bonus: 10, fav: 'summer',
    sprout: '#86cf75', bush: '#2f7d33', fruit: '#7fc24a', fruitAlt: '#2e6b2e',
    blurb: 'Thirsty giant, worth the water.',
  },
  pumpkin: {
    name: 'Pumpkin', days: 5, thirst: 30, seedCost: 9, base: 22, bonus: 9, fav: 'autumn',
    sprout: '#8fce7d', bush: '#4a7d2f', fruit: '#ef7d1a', fruitAlt: '#c85a10',
    blurb: 'Autumn gold, slow to ripen.',
  },
  frostberry: {
    name: 'Frostberry', days: 4, thirst: 20, seedCost: 12, base: 30, bonus: 12, fav: 'winter',
    sprout: '#9fd8c9', bush: '#3d6b5e', fruit: '#4a6fd4', fruitAlt: '#8fb7ff',
    blurb: 'Sweetest after a frost.',
  },
};

export const CROP_IDS = ['turnip', 'tomato', 'sunmelon', 'pumpkin', 'frostberry'];

export const TOOLS = [
  { id: 'plant', key: '1', label: 'Plant', hint: 'sow selected seed' },
  { id: 'water', key: '2', label: 'Water', hint: 'soak a bed' },
  { id: 'harvest', key: '3', label: 'Harvest', hint: 'pick ripe crops' },
  { id: 'spray', key: '4', label: 'Spray', hint: 'clear aphids · 1c' },
  { id: 'feed', key: '5', label: 'Feed', hint: 'fertilise · 3c' },
  { id: 'inspect', key: '6', label: 'Inspect', hint: 'read a bed' },
];

export const ECONOMY = {
  startCoins: 39,
  startSeeds: { turnip: 5, tomato: 3, sunmelon: 2, pumpkin: 2, frostberry: 1 },
  canMax: 12,
  sprayCost: 1,
  feedCost: 3,
  plots: 20,
  cols: 5,
  rows: 4,
  daysPerSeason: 10,
  moistStart: 40,
  moistMinGrow: 25,
  aphidChance: 0.12,
};

export const SCORE = {
  contractsForStar: 3,
  coinsForStar: 200,
};

export const CONTRACTS = {
  spring: { crop: 'turnip', count: 4, reward: 25, text: 'Harvest 4 turnips' },
  summer: { crop: 'tomato', count: 3, reward: 30, text: 'Harvest 3 tomatoes' },
  autumn: { crop: 'pumpkin', count: 3, reward: 35, text: 'Harvest 3 pumpkins' },
  winter: { crop: 'frostberry', count: 3, reward: 40, text: 'Harvest 3 frostberries' },
};

export const WEATHER = {
  sunny: { label: 'Sunny', drain: 1, grows: true, rain: false },
  rain: { label: 'Rain', drain: 0, grows: true, rain: true },
  heat: { label: 'Heatwave', drain: 2, grows: true, rain: false },
  storm: { label: 'Storm', drain: 1, grows: true, rain: false },
  frost: { label: 'Frost', drain: 1, grows: false, rain: false },
};

// Chance weights per season: [sunny, rain, heat, storm, frost].
export const WEATHER_WEIGHTS = {
  spring: [0.55, 0.25, 0.05, 0.07, 0.08],
  summer: [0.58, 0.16, 0.14, 0.07, 0.05],
  autumn: [0.55, 0.22, 0.04, 0.10, 0.09],
  winter: [0.50, 0.18, 0.02, 0.08, 0.22],
};

export const WEATHER_KINDS = ['sunny', 'rain', 'heat', 'storm', 'frost'];

// Every clickable rectangle, computed once so drawing, input and the
// test hook all agree about where things are.
export function layout() {
  const beds = [];
  const bedW = 146;
  const bedH = 128;
  const gap = 12;
  const gx = 224;
  const gy = 76;
  for (let i = 0; i < ECONOMY.plots; i++) {
    const col = i % ECONOMY.cols;
    const row = Math.floor(i / ECONOMY.cols);
    beds.push({ x: gx + col * (bedW + gap), y: gy + row * (bedH + gap), w: bedW, h: bedH });
  }
  const tools = TOOLS.map((t, i) => ({ ...t, x: 12, y: 102 + i * 48, w: 200, h: 42 }));
  const satchel = CROP_IDS.map((id, i) => ({ id, x: 12, y: 422 + i * 40, w: 200, h: 36 }));
  const forecast = [];
  for (let i = 0; i < 7; i++) forecast.push({ x: 1012, y: 158 + i * 34, w: 256, h: 30 });
  return {
    hud: { x: 0, y: 0, w: 1280, h: 64 },
    toolsTitle: { x: 12, y: 76, w: 200, h: 22 },
    tools,
    satchelTitle: { x: 12, y: 396, w: 200, h: 22 },
    satchel,
    basketBox: { x: 12, y: 630, w: 200, h: 70 },
    sellBtn: { x: 12, y: 708, w: 200, h: 40 },
    garden: { x: gx, y: gy, w: 5 * bedW + 4 * gap, h: 4 * bedH + 3 * gap },
    beds,
    strip: { x: 224, y: 636, w: 778, h: 148 },
    gardenerZone: { x: 224, y: 636, w: 300, h: 148 },
    hintsZone: { x: 532, y: 636, w: 470, h: 148 },
    weatherTitle: { x: 1012, y: 76, w: 256, h: 22 },
    todayBox: { x: 1012, y: 100, w: 256, h: 50 },
    forecast,
    contractBox: { x: 1012, y: 404, w: 256, h: 96 },
    wellBtn: { x: 1012, y: 512, w: 256, h: 44 },
    endDayBtn: { x: 1012, y: 568, w: 256, h: 44 },
    logBox: { x: 1012, y: 624, w: 256, h: 160 },
  };
}

export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
