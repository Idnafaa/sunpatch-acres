// Sunpatch Acres — entrypoint: state, actions, the day loop.
// Boots from the canvas in index.html, owns the garden state, and hands
// a read-only view to the renderer every frame.

import { CONTRACTS, CROPS, ECONOMY, SCORE, SEASONS, TOOLS, hit, layout } from './tuning.js';
import { makeRng } from './rng.js';
import { rollDay, rollWeek } from './weather.js';
import { clearAphids, feedNow, isRipe, newBed, pick, soak, sow, stepDay } from './plots.js';
import { basketTotal, buySeed, contractsMet, newLedger, newPurse, noteHarvest, salePrice, sellAll, stash } from './purse.js';
import { makeBoard } from './sound.js';
import { render } from './draw.js';
import { wireInput } from './controls.js';
import { setupScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const L = layout();
const board = makeBoard();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = params.get('seed');
const rng = makeRng(seedParam ? parseInt(seedParam, 10) : (Math.random() * 2147483647) | 0);

function freshState() {
  const beds = [];
  for (let i = 0; i < ECONOMY.plots; i++) beds.push(newBed(i));
  return {
    seasonIdx: 0,
    day: 1,
    purse: newPurse(),
    ledger: newLedger(),
    can: ECONOMY.canMax,
    beds,
    forecast: rollWeek(rng, 'spring'),
    tool: 'plant',
    seed: 'turnip',
    overlay: null,
    overlayData: null,
    log: ['Welcome to Sunpatch Acres — plant something!'],
    hoverBed: -1,
    gardener: { x: 330, y: 742, pose: 'idle' },
    gardenerTarget: 330,
    waterUntil: 0,
    stats: { harvested: 0, earned: 0, seasonHarvested: 0, seasonEarned: 0 },
    rng,
    now: 0,
  };
}

let state = freshState();

function seasonId() {
  return SEASONS[state.seasonIdx].id;
}

function say(msg) {
  state.log.push(msg);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

function deny(msg) {
  say(msg);
  board.error();
}

function bedCenter(index) {
  const rect = L.beds[index];
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function walkTo(index) {
  const at = bedCenter(index);
  state.gardenerTarget = at.x;
}

function applyTool(index) {
  const bed = state.beds[index];
  const tool = state.tool;
  if (tool === 'plant') {
    if (bed.crop) return deny(`Bed ${index + 1} is already planted.`);
    if (state.purse.seeds[state.seed] <= 0) return deny(`No ${CROPS[state.seed].name.toLowerCase()} seeds left — press B to buy.`);
    sow(bed, state.seed);
    state.purse.seeds[state.seed] -= 1;
    walkTo(index);
    board.plant();
    say(`Planted ${CROPS[state.seed].name.toLowerCase()} in bed ${index + 1}.`);
    return;
  }
  if (tool === 'water') {
    if (state.can <= 0) return deny('The can is empty — refill at the well (R).');
    if (bed.moisture >= 100) return deny(`Bed ${index + 1} is already soaked.`);
    soak(bed);
    state.can -= 1;
    walkTo(index);
    state.gardener.pose = 'water';
    state.waterUntil = performance.now() + 900;
    board.water();
    say(`Watered bed ${index + 1}. Moisture 100.`);
    if (state.can <= 3) say('The can is getting low — refill at the well (R).');
    return;
  }
  if (tool === 'harvest') {
    if (!bed.crop) return deny(`Bed ${index + 1} is empty.`);
    if (!isRipe(bed)) return deny(`Not ripe yet — ${bed.growth}/${CROPS[bed.crop].days} days grown.`);
    const cropId = pick(bed);
    stash(state.purse, cropId);
    state.stats.harvested += 1;
    state.stats.seasonHarvested += 1;
    const reward = noteHarvest(state.ledger, seasonId(), cropId);
    if (reward > 0) {
      state.purse.coins += reward;
      state.stats.seasonEarned += reward;
      board.win();
      say(`Contract done! +${reward}c reward.`);
    }
    walkTo(index);
    board.harvest();
    say(`Harvested a ${CROPS[cropId].name.toLowerCase()} into the basket.`);
    return;
  }
  if (tool === 'spray') {
    if (!bed.aphids) return deny(`No aphids on bed ${index + 1}.`);
    if (state.purse.coins < ECONOMY.sprayCost) return deny('Not enough coins to spray.');
    clearAphids(bed);
    state.purse.coins -= ECONOMY.sprayCost;
    board.spray();
    say(`Sprayed the aphids off bed ${index + 1} (−${ECONOMY.sprayCost}c).`);
    return;
  }
  if (tool === 'feed') {
    if (!bed.crop) return deny(`Nothing to feed in bed ${index + 1}.`);
    if (isRipe(bed)) return deny('Already ripe — feed something still growing.');
    if (state.purse.coins < ECONOMY.feedCost) return deny('Not enough coins for fertiliser.');
    feedNow(bed);
    state.purse.coins -= ECONOMY.feedCost;
    board.feed();
    say(`Fed bed ${index + 1} — a growth spurt (−${ECONOMY.feedCost}c).`);
    return;
  }
  // inspect
  if (!bed.crop) {
    say(`Bed ${index + 1}: bare soil, moisture ${bed.moisture}.`);
  } else {
    const crop = CROPS[bed.crop];
    say(`Bed ${index + 1}: ${crop.name} ${bed.growth}/${crop.days}, moisture ${bed.moisture}${bed.aphids ? ', aphids!' : ''}.`);
  }
}

function buySelectedSeed() {
  const cropId = state.seed;
  if (buySeed(state.purse, cropId)) {
    board.coins();
    say(`Bought a ${CROPS[cropId].name.toLowerCase()} seed for ${CROPS[cropId].seedCost}c.`);
  } else {
    deny(`Need ${CROPS[cropId].seedCost}c for a ${CROPS[cropId].name.toLowerCase()} seed.`);
  }
}

function sellBasket() {
  const count = basketTotal(state.purse);
  if (count === 0) return deny('The basket is empty — harvest something first.');
  const gained = sellAll(state.purse, seasonId());
  state.stats.earned += gained;
  state.stats.seasonEarned += gained;
  board.coins();
  say(`Sold ${count} crops for ${gained}c.`);
}

function refillCan() {
  if (state.can === ECONOMY.canMax) {
    say('The can is already full.');
    return;
  }
  state.can = ECONOMY.canMax;
  board.water();
  say('Can refilled at the well — 12 charges.');
}

function showSeasonSummary() {
  const season = SEASONS[state.seasonIdx];
  const entry = state.ledger[season.id];
  const contract = CONTRACTS[season.id];
  const lastSeason = state.seasonIdx === SEASONS.length - 1;
  state.overlay = 'summary';
  state.overlayData = {
    seasonName: season.name,
    harvested: state.stats.seasonHarvested,
    earned: state.stats.seasonEarned,
    contractDone: entry.done,
    reward: contract.reward,
    nextSeason: lastSeason ? null : SEASONS[state.seasonIdx + 1].name,
  };
  state.stats.seasonHarvested = 0;
  state.stats.seasonEarned = 0;
}

function showYearEnd() {
  const met = contractsMet(state.ledger);
  const stars = 1 + (met >= SCORE.contractsForStar ? 1 : 0) + (state.purse.coins >= SCORE.coinsForStar ? 1 : 0);
  state.overlay = 'yearend';
  state.overlayData = {
    stars,
    harvested: state.stats.harvested,
    contractsMet: met,
    coins: state.purse.coins,
  };
}

function endDay() {
  const weather = state.forecast[0];
  let notes = 0;
  for (const bed of state.beds) {
    for (const note of stepDay(bed, weather, state.rng)) {
      if (notes < 3) say(note);
      notes += 1;
    }
  }
  state.forecast.shift();
  state.forecast.push(rollDay(state.rng, seasonId()));
  board.dayChime();
  state.day += 1;
  if (state.day > ECONOMY.daysPerSeason) {
    state.day = 1;
    showSeasonSummary();
  } else {
    say(`Day ${state.day} of ${SEASONS[state.seasonIdx].name}.`);
  }
}

function dismissOverlay() {
  if (state.overlay === 'summary') {
    const wasLast = state.overlayData.nextSeason === null;
    state.overlay = null;
    state.overlayData = null;
    if (wasLast) {
      showYearEnd();
    } else {
      state.seasonIdx += 1;
      state.forecast = rollWeek(state.rng, seasonId());
      say(`${SEASONS[state.seasonIdx].name} begins — new contract on the board.`);
    }
  } else if (state.overlay === 'yearend') {
    state = freshState();
    say('A new year in Sunpatch Acres — plant something!');
  }
}

function onTap(x, y) {
  board.unlock();
  if (state.overlay) {
    dismissOverlay();
    return;
  }
  for (const tool of L.tools) {
    if (hit(tool, x, y)) {
      state.tool = tool.id;
      board.click();
      say(`Tool: ${tool.label}.`);
      return;
    }
  }
  for (const row of L.satchel) {
    if (hit(row, x, y)) {
      state.seed = row.id;
      board.click();
      say(`${CROPS[row.id].name} selected — ${CROPS[row.id].blurb}`);
      return;
    }
  }
  if (hit(L.sellBtn, x, y)) {
    sellBasket();
    return;
  }
  if (hit(L.wellBtn, x, y)) {
    refillCan();
    return;
  }
  if (hit(L.endDayBtn, x, y)) {
    endDay();
    return;
  }
  for (let i = 0; i < L.beds.length; i++) {
    if (hit(L.beds[i], x, y)) {
      applyTool(i);
      return;
    }
  }
}

function onMove(x, y) {
  state.hoverBed = -1;
  if (x < 0) return;
  for (let i = 0; i < L.beds.length; i++) {
    if (hit(L.beds[i], x, y)) {
      state.hoverBed = i;
      return;
    }
  }
}

function onAction(action) {
  board.unlock();
  if (action.kind === 'tool') {
    state.tool = action.id;
    board.click();
    return;
  }
  if (action.kind === 'cycle') {
    const at = TOOLS.findIndex((t) => t.id === state.tool);
    state.tool = TOOLS[(at + 1) % TOOLS.length].id;
    board.click();
    say(`Tool: ${TOOLS[(at + 1) % TOOLS.length].label}.`);
    return;
  }
  if (action.kind === 'buy') {
    buySelectedSeed();
    return;
  }
  if (action.kind === 'sell') {
    sellBasket();
    return;
  }
  if (action.kind === 'refill') {
    refillCan();
    return;
  }
  if (action.kind === 'mute') {
    const nowMuted = board.toggleMute();
    say(nowMuted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (action.kind === 'dismiss') {
    if (state.overlay) dismissOverlay();
    return;
  }
  // 'end': Space — dismisses an overlay, otherwise ends the day.
  if (state.overlay) dismissOverlay();
  else endDay();
}

wireInput(canvas, { onTap, onMove, onAction });

if (shotName) {
  setupScene(state, shotName, seedParam ? parseInt(seedParam, 10) : 1);
  state.gardenerTarget = state.gardener.x;
}

function frame(now) {
  state.now = now;
  const g = state.gardener;
  g.x += (state.gardenerTarget - g.x) * 0.08;
  if (g.pose === 'water' && now > state.waterUntil) g.pose = 'idle';
  render(ctx, {
    layout: L,
    seasonIdx: state.seasonIdx,
    day: state.day,
    purse: state.purse,
    can: state.can,
    beds: state.beds,
    forecast: state.forecast,
    ledger: state.ledger,
    overlay: state.overlay,
    overlayData: state.overlayData,
    log: state.log,
    hoverBed: state.hoverBed,
    tool: state.tool,
    seed: state.seed,
    gardener: state.gardener,
    stats: state.stats,
    now,
  });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Small read-only handle for automated play-testing.
window.__sunpatch = {
  version: 'fresh-2',
  get state() {
    return state;
  },
  layout: L,
  bedCenter,
  salePrice,
};
