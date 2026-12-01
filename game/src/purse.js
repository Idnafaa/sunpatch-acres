// Sunpatch Acres — coins, seeds and the harvest basket.
// The purse owns the money; the ledger owns the per-season harvest
// contract. Prices pay a bonus when a crop is sold in its favourite season.

import { CONTRACTS, CROPS, CROP_IDS, ECONOMY } from './tuning.js';

export function newPurse() {
  return {
    coins: ECONOMY.startCoins,
    seeds: { ...ECONOMY.startSeeds },
    basket: { turnip: 0, tomato: 0, sunmelon: 0, pumpkin: 0, frostberry: 0 },
  };
}

export function seedCostOf(cropId) {
  return CROPS[cropId].seedCost;
}

// Sale price right now: base, plus the favourite-season bonus.
export function salePrice(cropId, seasonId) {
  const crop = CROPS[cropId];
  return crop.base + (crop.fav === seasonId ? crop.bonus : 0);
}

export function canAfford(purse, cost) {
  return purse.coins >= cost;
}

export function buySeed(purse, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (!canAfford(purse, cost)) return false;
  purse.coins -= cost;
  purse.seeds[cropId] += 1;
  return true;
}

export function stash(purse, cropId) {
  purse.basket[cropId] += 1;
}

export function basketTotal(purse) {
  return CROP_IDS.reduce((sum, id) => sum + purse.basket[id], 0);
}

export function basketWorth(purse, seasonId) {
  return CROP_IDS.reduce((sum, id) => sum + purse.basket[id] * salePrice(id, seasonId), 0);
}

// Sell everything in the basket at today's prices.
export function sellAll(purse, seasonId) {
  const gained = basketWorth(purse, seasonId);
  if (gained === 0) return 0;
  for (const id of CROP_IDS) purse.basket[id] = 0;
  purse.coins += gained;
  return gained;
}

// --- Season harvest contract -------------------------------------------

export function newLedger() {
  const ledger = {};
  for (const seasonId of Object.keys(CONTRACTS)) {
    ledger[seasonId] = { have: 0, done: false, paid: false };
  }
  return ledger;
}

// Record one harvested crop. Returns the contract reward (0 usually,
// the reward once when the season's target is first met).
export function noteHarvest(ledger, seasonId, cropId) {
  const contract = CONTRACTS[seasonId];
  const entry = ledger[seasonId];
  if (!contract || !entry || entry.done) return 0;
  if (cropId !== contract.crop) return 0;
  entry.have += 1;
  if (entry.have >= contract.count) {
    entry.done = true;
    entry.paid = true;
    return contract.reward;
  }
  return 0;
}

export function contractsMet(ledger) {
  return Object.values(ledger).filter((entry) => entry.done).length;
}
