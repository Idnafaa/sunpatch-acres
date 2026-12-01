// The purse and the pantry: coins, seeds, the harvest basket and
// the season contract. Plots grow things; this file sells them.

import { CROPS, CROP_IDS, CONTRACTS, FAVOURITE_PRICE, OPENING_COINS, OPENING_SEEDS } from './tuning.js';

export function freshPurse() {
  return {
    coins: OPENING_COINS,
    earnedAllTime: 0,    // lifetime coins earned: the score
    seeds: { ...OPENING_SEEDS },
    basket: Object.fromEntries(CROP_IDS.map((id) => [id, 0])),
    pickedAllTime: 0,
    contract: null,      // {crop, count, reward, done, paid}
  };
}

export function openContract(purse, seasonIndex) {
  const def = CONTRACTS[seasonIndex];
  purse.contract = { ...def, done: 0, paid: false };
}

export function priceOf(cropId, seasonId) {
  const crop = CROPS[cropId];
  return crop.favSeason === seasonId
    ? Math.round(crop.basePrice * FAVOURITE_PRICE)
    : crop.basePrice;
}

export function basketTotal(purse, seasonId) {
  return CROP_IDS.reduce((sum, id) => sum + purse.basket[id] * priceOf(id, seasonId), 0);
}

export function buyOneSeed(purse, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (purse.coins < cost) return false;
  purse.coins -= cost;
  purse.seeds[cropId] += 1;
  return true;
}

// A picked crop lands in the basket and ticks the season contract.
export function logPick(purse, cropId) {
  purse.basket[cropId] += 1;
  purse.pickedAllTime += 1;
  const c = purse.contract;
  if (!c || c.paid || c.crop !== cropId || c.done >= c.count) return 'plain';
  c.done += 1;
  if (c.done < c.count) return 'contract-step';
  c.paid = true;
  purse.coins += c.reward;
  purse.earnedAllTime += c.reward;
  return 'contract-done';
}

export function sellAll(purse, seasonId) {
  const value = basketTotal(purse, seasonId);
  if (value <= 0) return 0;
  purse.coins += value;
  purse.earnedAllTime += value;
  for (const id of CROP_IDS) purse.basket[id] = 0;
  return value;
}
