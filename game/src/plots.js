// The beds: soil, growth, pests and wilting. Pure state plus the
// dawn step — nothing in here draws anything or touches the page.

import {
  CROPS, BED_TOTAL, MOISTURE_TO_GROW, DRY_DAYS_TO_WILT,
  APHID_CHANCE, APHID_KILL_DAYS, FAVOURITE_GROWTH, FEED_GROWTH,
} from './tuning.js';

export function freshBed() {
  return {
    crop: null,        // key into CROPS once something is sown
    growth: 0,         // watered days banked, against crop.growDays
    moisture: 55,      // 0..100 soil water
    dryStreak: 0,      // dawns in a row below the growth threshold
    aphids: false,     // pests on this bed
    aphidDays: 0,      // dawns the aphids have been feeding
    fed: false,        // fertilised for this planting
    dead: false,       // wilted or eaten: needs the shovel
  };
}

export function freshGarden() {
  return Array.from({ length: BED_TOTAL }, freshBed);
}

// Growth stages, as fractions of the crop's full grow time.
const STAGE_CUTS = [
  [0.01, 'seed'],
  [0.38, 'sprout'],
  [0.75, 'growing'],
  [1, 'ripening'],
];

export function growthStage(bed) {
  if (!bed.crop) return 'empty';
  if (bed.dead) return 'dead';
  const ratio = bed.growth / CROPS[bed.crop].growDays;
  for (const [cut, name] of STAGE_CUTS) {
    if (ratio < cut) return name;
  }
  return 'mature';
}

export function isRipe(bed) {
  return bed.crop !== null && !bed.dead && bed.growth >= CROPS[bed.crop].growDays;
}

export function sow(bed, cropId) {
  bed.crop = cropId;
  bed.growth = 0;
  bed.dryStreak = 0;
  bed.aphids = false;
  bed.aphidDays = 0;
  bed.fed = false;
  bed.dead = false;
}

export function clear(bed) {
  const keptMoisture = bed.moisture;
  Object.assign(bed, freshBed(), { moisture: keptMoisture });
}

function clampWater(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

// One dawn for every bed. `today` is the day's WEATHER entry.
// Returns the notable events ({kind, crop}) for the field notes.
export function runDawn(beds, today, seasonId, rng) {
  const events = [];
  for (const bed of beds) {
    bed.moisture = clampWater(bed.moisture + today.soak);
    if (!bed.crop || bed.dead) continue;

    const crop = CROPS[bed.crop];
    bed.moisture = clampWater(bed.moisture - crop.thirst * 0.35);

    if (bed.aphids) {
      bed.aphidDays += 1;
      if (bed.aphidDays >= APHID_KILL_DAYS) {
        bed.dead = true;
        events.push({ kind: 'eaten', crop: bed.crop });
      }
      continue; // a pestered crop cannot grow
    }

    if (bed.moisture >= MOISTURE_TO_GROW) {
      let pace = 1;
      if (crop.favSeason === seasonId) pace *= FAVOURITE_GROWTH;
      if (bed.fed) pace *= FEED_GROWTH;
      bed.growth = Math.min(crop.growDays, bed.growth + pace);
      bed.dryStreak = 0;
    } else {
      bed.dryStreak += 1;
      if (bed.dryStreak >= DRY_DAYS_TO_WILT) {
        bed.dead = true;
        events.push({ kind: 'wilted', crop: bed.crop });
        continue;
      }
    }

    if (today.id === 'storm' && bed.growth < 1 && rng.hits(0.3)) {
      bed.dead = true;
      events.push({ kind: 'storm', crop: bed.crop });
      continue;
    }
    if (today.id === 'frost' && crop.favSeason === 'summer' && rng.hits(0.25)) {
      bed.growth = Math.max(0, bed.growth - 1);
      events.push({ kind: 'frostnip', crop: bed.crop });
      continue;
    }
    // Aphids settle on a crop that has started to grow.
    if (bed.growth > 0.5 && rng.hits(APHID_CHANCE)) {
      bed.aphids = true;
      bed.aphidDays = 0;
      events.push({ kind: 'pest', crop: bed.crop });
    }
  }
  return events;
}
