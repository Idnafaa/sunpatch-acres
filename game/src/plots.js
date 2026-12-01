// Sunpatch Acres — one garden bed and what a day does to it.
// A bed holds a crop, its growth, its moisture and any aphids. All of
// the overnight rules live here: rain soaks, thirst drains, frost stalls,
// aphids arrive.

import { CROPS, ECONOMY } from './tuning.js';
import { drainFactor, growthAllowed, isWet } from './weather.js';

export function newBed(index) {
  return { index, crop: null, growth: 0, moisture: ECONOMY.moistStart, aphids: false };
}

export function isEmpty(bed) {
  return bed.crop === null;
}

export function isRipe(bed) {
  if (!bed.crop) return false;
  return bed.growth >= CROPS[bed.crop].days;
}

// Visual stage: empty, sprout, growing, or ripe.
export function stageOf(bed) {
  if (!bed.crop) return 'empty';
  if (isRipe(bed)) return 'ripe';
  if (bed.growth === 0) return 'sprout';
  return 'growing';
}

export function sow(bed, cropId) {
  bed.crop = cropId;
  bed.growth = 0;
  bed.aphids = false;
  if (bed.moisture < ECONOMY.moistStart) bed.moisture = ECONOMY.moistStart;
}

export function soak(bed) {
  bed.moisture = 100;
}

export function pick(bed) {
  const crop = bed.crop;
  bed.crop = null;
  bed.growth = 0;
  bed.aphids = false;
  bed.moisture = 30;
  return crop;
}

export function clearAphids(bed) {
  bed.aphids = false;
}

export function feedNow(bed) {
  if (!bed.crop) return false;
  const crop = CROPS[bed.crop];
  bed.growth = Math.min(crop.days, bed.growth + 1);
  bed.moisture = Math.min(100, bed.moisture + 15);
  return true;
}

// One overnight step. Returns short event notes for the message log.
export function stepDay(bed, weatherKind, rng) {
  const notes = [];
  if (!bed.crop) {
    // Bare soil still drinks the rain.
    if (isWet(weatherKind)) bed.moisture = 100;
    return notes;
  }
  const crop = CROPS[bed.crop];
  if (isWet(weatherKind)) {
    bed.moisture = 100;
  }
  if (weatherKind === 'storm') {
    // A storm flattens the soil: moisture is washed down to damp.
    bed.moisture = Math.min(bed.moisture, 60);
    notes.push(`Storm soaked bed ${bed.index + 1}.`);
  }
  const dampEnough = bed.moisture >= ECONOMY.moistMinGrow;
  if (bed.aphids) {
    notes.push(`Aphids are eating the ${crop.name.toLowerCase()} in bed ${bed.index + 1}.`);
  } else if (dampEnough && growthAllowed(weatherKind, bed.crop)) {
    bed.growth = Math.min(crop.days, bed.growth + 1);
  } else if (weatherKind === 'frost' && bed.crop !== 'frostberry') {
    notes.push(`Frost held the ${crop.name.toLowerCase()} in bed ${bed.index + 1}.`);
  } else if (!dampEnough) {
    notes.push(`Bed ${bed.index + 1} is too dry to grow.`);
  }
  if (!isWet(weatherKind)) {
    bed.moisture = Math.max(0, bed.moisture - crop.thirst * drainFactor(weatherKind));
  }
  if (!bed.aphids && !isRipe(bed) && rng.chance(ECONOMY.aphidChance)) {
    bed.aphids = true;
    notes.push(`Aphids found bed ${bed.index + 1}! Spray them (tool 4).`);
  }
  return notes;
}
