// Sunpatch Acres — entry point. Owns the game state and the day
// cycle, wires controls and drawing together, and runs the frame
// loop. Rules live in plots.js and purse.js; this file only decides
// what a click or a keypress means for the garden.

import { SEASONS, CROPS, POUR_AMOUNT, CAN_MAX, SPRAY_PRICE, FEED_PRICE } from './tuning.js';
import { freshGarden, sow, clear, isRipe, runDawn } from './plots.js';
import { freshPurse, openContract, buyOneSeed, logPick, sellAll } from './purse.js';
import { rollWeek } from './weather.js';
import { makeRng } from './rng.js';
import { makeRenderer, bedRect } from './draw.js';
import { attachControls } from './controls.js';
import { sfx } from './sound.js';
import { applyShotScene } from './scenes.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20261201);
const rng = makeRng(seed);

export const state = {
  beds: freshGarden(),
  purse: freshPurse(),
  seasonIndex: 0,
  dayInSeason: 0,
  year: 1,
  weatherWeek: [],
  canCharges: CAN_MAX,
  tool: 'water',
  seedId: 'turnip',
  notes: [],
  overlay: null,
  seasonHarvested: 0,
  seasonEarnedAtStart: 0,
};

export const ui = {
  hoverBed: -1,
  gardenerBed: 7,
  particles: [],
  time: 0,
  lastWaterAt: -9999,
};

export function note(line) {
  state.notes.push(line);
  if (state.notes.length > 24) state.notes.splice(0, state.notes.length - 24);
}

function sparkle(x, y, color, n = 10, spread = 60) {
  for (let i = 0; i < n; i++) {
    ui.particles.push({
      x, y,
      vx: rng.between(-spread, spread),
      vy: rng.between(-90, -20),
      life: 0, maxLife: rng.between(350, 700),
      color, size: rng.between(2, 4.5),
    });
  }
}

function bedMiddle(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function refuse(message) {
  note(message);
  sfx.error();
}

// ---------- player actions ----------

export const actions = {
  clickBed(index) {
    const bed = state.beds[index];
    ui.gardenerBed = index;
    const c = bedMiddle(index);
    if (state.tool === 'plant') {
      if (bed.crop) return refuse('That bed is already planted.');
      if (state.purse.seeds[state.seedId] <= 0) {
        return refuse(`No ${CROPS[state.seedId].label} seeds left — buy more in the satchel.`);
      }
      state.purse.seeds[state.seedId] -= 1;
      sow(bed, state.seedId);
      sparkle(c.x, c.y + 20, '#8a6b45', 8, 40);
      sfx.plant();
      note(`Sowed ${CROPS[state.seedId].label}. Keep its soil moist!`);
    } else if (state.tool === 'water') {
      if (state.canCharges <= 0) return refuse('The can is empty — click the well to refill.');
      state.canCharges -= 1;
      bed.moisture = Math.min(100, bed.moisture + POUR_AMOUNT);
      ui.lastWaterAt = ui.time;
      sparkle(c.x, c.y - 10, '#6ec3ff', 12, 30);
      sfx.water();
      // A nudge before the can runs dry mid-round.
      if (state.canCharges === 3) note('The can is nearly empty — refill it at the well soon.');
    } else if (state.tool === 'harvest') {
      if (!bed.crop) return refuse('Nothing grows in that bed.');
      if (bed.dead) return refuse('That crop is lost. Clear it with the shovel.');
      if (!isRipe(bed)) return refuse(`${CROPS[bed.crop].label} is not ripe yet.`);
      const cropId = bed.crop;
      const result = logPick(state.purse, cropId);
      state.seasonHarvested += 1;
      clear(bed);
      sparkle(c.x, c.y, CROPS[cropId].fruit, 14, 70);
      sfx.harvest();
      if (result === 'contract-done') {
        note(`Contract complete! +${state.purse.contract.reward}c bonus.`);
        sfx.coin();
      } else if (result === 'contract-step') {
        note(`Picked a ${CROPS[cropId].label} — contract ${state.purse.contract.done}/${state.purse.contract.count}.`);
      } else {
        note(`Picked a ${CROPS[cropId].label} into the basket.`);
      }
    } else if (state.tool === 'spray') {
      if (!bed.aphids) return refuse('No aphids on that bed.');
      if (state.purse.coins < SPRAY_PRICE) return refuse('Spray costs 1 coin and the purse is empty.');
      state.purse.coins -= SPRAY_PRICE;
      bed.aphids = false;
      bed.aphidDays = 0;
      sparkle(c.x, c.y, '#b9e29a', 10, 40);
      sfx.spray();
      note('Aphids chased off. The crop can breathe again.');
    } else if (state.tool === 'feed') {
      if (!bed.crop || bed.dead) return refuse('Feed a living crop.');
      if (bed.fed) return refuse('Already fed — it is growing faster.');
      if (state.purse.coins < FEED_PRICE) return refuse('Fertiliser costs 3 coins.');
      state.purse.coins -= FEED_PRICE;
      bed.fed = true;
      sparkle(c.x, c.y, '#ffe066', 10, 40);
      sfx.plant();
      note(`${CROPS[bed.crop].label} fed. It will grow 25% faster.`);
    } else if (state.tool === 'shovel') {
      if (!bed.crop) return refuse('That bed is already bare soil.');
      const wasDead = bed.dead;
      clear(bed);
      sfx.thud();
      note(wasDead ? 'Cleared the wilted crop. Fresh start.' : 'Bed cleared back to bare soil.');
    }
  },

  clickWell() {
    if (state.canCharges >= CAN_MAX) return note('The can is already full.');
    state.canCharges = CAN_MAX;
    sfx.water();
    note('Watering can refilled at the well.');
  },

  buySeed(cropId) {
    if (buyOneSeed(state.purse, cropId)) {
      sfx.coin();
      note(`Bought a ${CROPS[cropId].label} seed for ${CROPS[cropId].seedCost}c.`);
    } else {
      refuse(`Not enough coins for a ${CROPS[cropId].label} seed.`);
    }
  },

  selectSeed(cropId) {
    state.seedId = cropId;
    state.tool = 'plant';
  },

  selectTool(toolId) {
    state.tool = toolId;
  },

  sell() {
    const value = sellAll(state.purse, SEASONS[state.seasonIndex].id);
    if (value <= 0) return refuse('The basket is empty.');
    sfx.coin();
    note(`Sold the basket at the stall for ${value}c.`);
  },

  endDay() {
    if (state.overlay) return;
    sfx.dawn();
    if (state.dayInSeason < 6) {
      state.dayInSeason += 1;
      runDawnForToday();
    } else {
      state.overlay = buildSeasonSummary();
    }
  },

  overlayButton() {
    const wasYearEnd = state.seasonIndex === 3;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (wasYearEnd) state.year += 1;
    state.dayInSeason = 0;
    state.overlay = null;
    startSeason();
    runDawnForToday();
  },
};

// ---------- the day cycle ----------

function runDawnForToday() {
  const season = SEASONS[state.seasonIndex];
  const today = state.weatherWeek[state.dayInSeason];
  const ripeBefore = new Set(
    state.beds.map((b, i) => (isRipe(b) ? i : -1)).filter((i) => i >= 0),
  );
  const events = runDawn(state.beds, today, season.id, rng);
  note(`— ${season.label} day ${state.dayInSeason + 1}: ${today.label}. ${today.note}`);
  // Call out anything that ripened overnight, so the player never
  // misses a glowing bed first thing in the morning.
  state.beds.forEach((bed, i) => {
    if (isRipe(bed) && !ripeBefore.has(i)) {
      note(`A ${CROPS[bed.crop].label} ripened overnight — pick it while it glows!`);
    }
  });
  for (const ev of events) {
    const name = CROPS[ev.crop].label;
    if (ev.kind === 'wilted') note(`A ${name} wilted from thirst.`);
    if (ev.kind === 'eaten') note(`Aphids finished off a ${name}!`);
    if (ev.kind === 'storm') note(`The storm flattened a young ${name}.`);
    if (ev.kind === 'frostnip') note(`Frost nipped a ${name} back a day.`);
    if (ev.kind === 'pest') note(`Aphids moved onto a ${name} — spray it soon!`);
  }
}

function startSeason() {
  state.weatherWeek = rollWeek(rng, state.seasonIndex);
  openContract(state.purse, state.seasonIndex);
  state.seasonHarvested = 0;
  state.seasonEarnedAtStart = state.purse.earnedAllTime;
  const season = SEASONS[state.seasonIndex];
  const c = state.purse.contract;
  note(`${season.label} is here! Contract: harvest ${c.count} × ${CROPS[c.crop].label} for ${c.reward}c.`);
}

function buildSeasonSummary() {
  const season = SEASONS[state.seasonIndex];
  const earned = state.purse.earnedAllTime - state.seasonEarnedAtStart;
  const c = state.purse.contract;
  const lines = [
    `Harvested this season: ${state.seasonHarvested} crops`,
    `Coins earned: ${earned}c   ·   Purse: ${state.purse.coins}c`,
    c.paid ? `Contract: complete (+${c.reward}c)` : `Contract: ${c.done}/${c.count} — no bonus this time`,
    `Lifetime score: ${state.purse.earnedAllTime}`,
  ];
  if (state.seasonIndex === 3) {
    const stars = state.purse.earnedAllTime >= 400 ? '★★★' : state.purse.earnedAllTime >= 220 ? '★★' : '★';
    return {
      title: `Year ${state.year} Complete! ${stars}`,
      lines: [...lines, 'The garden rests under frost…', '…and wakes ready for spring.'],
      button: `Start Year ${state.year + 1}`,
    };
  }
  const next = SEASONS[state.seasonIndex + 1];
  return { title: `${season.label} Wraps Up`, lines, button: `Begin ${next.label}` };
}

// ---------- boot and frame loop ----------

function boot() {
  const canvas = document.getElementById('game');
  const renderer = makeRenderer(canvas);
  startSeason();
  note('Welcome to Sunpatch Acres! Sow seeds, keep beds');
  note('watered, and pick crops when they glow gold.');

  const shot = params.get('shot');
  if (shot) applyShotScene(state, ui, shot);

  attachControls(canvas, renderer, state, actions, ui);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last);
    last = now;
    ui.time = now;
    for (const p of ui.particles) {
      p.life += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += (300 * dt) / 1000;
    }
    ui.particles = ui.particles.filter((p) => p.life < p.maxLife);
    renderer.draw(state, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // A handle for local play-testing and screenshot tooling.
  window.__sunpatch = { state, ui, actions };
}

boot();
