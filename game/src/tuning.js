// Sunpatch Acres — the numbers the whole game tunes against.
// Seasons, crops, the watering can, pests and the market all read
// their values from here, so balancing is one file, not ten.

export const GRID_COLS = 5;
export const GRID_ROWS = 4;
export const BED_TOTAL = GRID_COLS * GRID_ROWS;

export const DAYS_PER_SEASON = 7;

export const SEASONS = [
  { id: 'spring', label: 'Spring', sky: '#aee3f5', lawn: '#7ec850', lawnShade: '#68b23e' },
  { id: 'summer', label: 'Summer', sky: '#8fd8f2', lawn: '#8ed45a', lawnShade: '#76bd45' },
  { id: 'autumn', label: 'Autumn', sky: '#f2c98f', lawn: '#b5c254', lawnShade: '#9cab45' },
  { id: 'winter', label: 'Winter', sky: '#cfdff0', lawn: '#cfe0d8', lawnShade: '#b3ccc0' },
];

// growDays counts days of watered growth. thirst is the moisture a
// crop drinks each dawn. favSeason: +50% sale price and +25% growth.
export const CROPS = {
  turnip: {
    id: 'turnip', label: 'Turnip', growDays: 3, thirst: 26,
    seedCost: 4, basePrice: 11, favSeason: 'spring',
    leaf: '#4da34d', fruit: '#f3ead8', trim: '#9b6bb5',
    note: 'Fast and forgiving. Ready in 3 days.',
  },
  tomato: {
    id: 'tomato', label: 'Tomato', growDays: 5, thirst: 34,
    seedCost: 7, basePrice: 22, favSeason: 'summer',
    leaf: '#3f9142', fruit: '#e2483d', trim: '#c23327',
    note: 'Thirsty, but the market loves them.',
  },
  sunmelon: {
    id: 'sunmelon', label: 'Sunmelon', growDays: 6, thirst: 30,
    seedCost: 10, basePrice: 34, favSeason: 'summer',
    leaf: '#57a639', fruit: '#ffd94d', trim: '#f0a832',
    note: 'Golden melons that bask in summer.',
  },
  pumpkin: {
    id: 'pumpkin', label: 'Pumpkin', growDays: 8, thirst: 24,
    seedCost: 12, basePrice: 48, favSeason: 'autumn',
    leaf: '#5d9c3f', fruit: '#f08a24', trim: '#cf6f14',
    note: 'Slow giant. Autumn pays a premium.',
  },
  frostberry: {
    id: 'frostberry', label: 'Frostberry', growDays: 5, thirst: 22,
    seedCost: 9, basePrice: 30, favSeason: 'winter',
    leaf: '#4d7fa3', fruit: '#7fb2e8', trim: '#4d7fc9',
    note: 'Berries that sweeten in the cold.',
  },
};
export const CROP_IDS = Object.keys(CROPS);

// The can and the soil.
export const CAN_MAX = 12;
export const POUR_AMOUNT = 48;
export const MOISTURE_TO_GROW = 30;
export const DRY_DAYS_TO_WILT = 2;

// Aphids and fertiliser.
export const APHID_CHANCE = 0.09;
export const APHID_KILL_DAYS = 3;
export const SPRAY_PRICE = 1;
export const FEED_PRICE = 3;
export const FEED_GROWTH = 1.25;
export const FAVOURITE_GROWTH = 1.25;
export const FAVOURITE_PRICE = 1.5;

// Starting purse and satchel.
export const OPENING_COINS = 40;
export const OPENING_SEEDS = { turnip: 5, tomato: 3, sunmelon: 0, pumpkin: 0, frostberry: 0 };

// One harvest contract per season, in season order.
export const CONTRACTS = [
  { crop: 'turnip', count: 5, reward: 25 },
  { crop: 'tomato', count: 6, reward: 45 },
  { crop: 'pumpkin', count: 4, reward: 55 },
  { crop: 'frostberry', count: 5, reward: 50 },
];

export const TOOLS = [
  { id: 'plant', label: 'Plant', key: '1', hint: 'Click an empty bed to sow the chosen seed.' },
  { id: 'water', label: 'Water', key: '2', hint: 'Click a bed to pour. Click the well to refill the can.' },
  { id: 'harvest', label: 'Harvest', key: '3', hint: 'Click a glowing ripe crop to pick it.' },
  { id: 'spray', label: 'Spray', key: '4', hint: 'Click a bug-eaten bed to chase the aphids off (1 coin).' },
  { id: 'feed', label: 'Feed', key: '5', hint: 'Click a growing bed to fertilise it (3 coins, grows faster).' },
  { id: 'shovel', label: 'Shovel', key: '6', hint: 'Click a bed to clear it back to bare soil.' },
];
