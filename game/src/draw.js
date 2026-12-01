// Sunpatch Acres — every pixel on the canvas.
// One render pass paints the sky, the HUD, the tool rail, the satchel,
// the beds, the gardener, the calendar and any overlay. Nothing here
// changes game state; it only reads the view main.js hands it.

import { CANVAS_H, CONTRACTS, CROPS, CROP_IDS, ECONOMY, SEASONS, layout } from './tuning.js';
import { isRipe, stageOf } from './plots.js';
import { basketTotal, basketWorth, salePrice } from './purse.js';
import { weatherLabel } from './weather.js';

const INK = '#2e2416';
const PANEL = 'rgba(255,253,246,0.94)';
const PANEL_EDGE = '#b09a72';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, rect, fill) {
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = fill || PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color || INK;
  ctx.font = `${weight || ''} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function star(ctx, cx, cy, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drop(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.8, y, x, y + s * 0.7);
  ctx.quadraticCurveTo(x - s * 0.8, y, x, y - s);
  ctx.fillStyle = color || '#3a8dde';
  ctx.fill();
}

function glyph(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sun') {
    ctx.fillStyle = '#f5b81e';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5b81e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6);
      ctx.lineTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
      ctx.stroke();
    }
  } else if (kind === 'rain') {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath();
    ctx.arc(-s * 0.2, -s * 0.1, s * 0.35, 0, Math.PI * 2);
    ctx.arc(s * 0.25, -s * 0.15, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a8dde';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.35, s * 0.25);
      ctx.lineTo(i * s * 0.35 - s * 0.12, s * 0.55);
      ctx.stroke();
    }
  } else if (kind === 'heat') {
    ctx.strokeStyle = '#e2701d';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      const bx = i * s * 0.35;
      ctx.moveTo(bx, s * 0.5);
      ctx.quadraticCurveTo(bx + s * 0.2, s * 0.1, bx, -s * 0.3);
      ctx.quadraticCurveTo(bx - s * 0.2, -s * 0.55, bx, -s * 0.7);
      ctx.stroke();
    }
  } else if (kind === 'storm') {
    ctx.fillStyle = '#5a6b7d';
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.4, 0, Math.PI * 2);
    ctx.arc(s * 0.3, -s * 0.15, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5d21e';
    ctx.beginPath();
    ctx.moveTo(s * 0.05, s * 0.15);
    ctx.lineTo(-s * 0.15, s * 0.6);
    ctx.lineTo(s * 0.05, s * 0.6);
    ctx.lineTo(-s * 0.1, s * 0.95);
    ctx.lineTo(s * 0.3, s * 0.4);
    ctx.lineTo(s * 0.1, s * 0.4);
    ctx.closePath();
    ctx.fill();
  } else {
    // frost
    ctx.strokeStyle = '#7fb6e8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#bcd9f2';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function leaves(ctx, cx, cy, size, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * size * 0.55, cy + Math.sin(a) * size * 0.45, size * 0.5, size * 0.22, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrop(ctx, cropId, stage, cx, cy, t) {
  const crop = CROPS[cropId];
  if (stage === 'sprout') {
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 7, cy - 8, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, cy - 8, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 'growing') {
    leaves(ctx, cx, cy - 4, 20, crop.bush);
    ctx.fillStyle = crop.bush;
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // ripe: the crop itself, recognisable at a glance.
  leaves(ctx, cx, cy - 14, 22, crop.bush);
  if (cropId === 'turnip') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruitAlt;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 17, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'tomato') {
    for (const [dx, dy] of [[-12, 2], [10, -2], [0, 10]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx - 3, cy + dy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'sunmelon') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitAlt;
    ctx.lineWidth = 3;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + 2, 6, 18, 0, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    }
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitAlt;
    ctx.lineWidth = 2.5;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * 0.6, cy + 2, 7, 20, 0, -Math.PI / 2.2, Math.PI / 2.2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d8a3c';
    ctx.fillRect(cx - 2, cy - 22, 4, 10);
  } else {
    // frostberry
    for (const [dx, dy] of [[-12, 0], [0, -8], [12, 2], [-5, 8], [8, 9]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitAlt;
      ctx.beginPath();
      ctx.arc(cx + dx - 2, cy + dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBed(ctx, bed, rect, hovered, t) {
  const wet = bed.moisture / 100;
  const dryR = 169;
  const dryG = 124;
  const dryB = 80;
  const wetR = 107;
  const wetG = 68;
  const wetB = 35;
  const r = Math.round(dryR + (wetR - dryR) * wet);
  const g = Math.round(dryG + (wetG - dryG) * wet);
  const b = Math.round(dryB + (wetB - dryB) * wet);
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,15,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(60,35,15,0.3)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const y = rect.y + (rect.h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, y);
    ctx.lineTo(rect.x + rect.w - 10, y);
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 + 6;
  if (bed.crop) {
    const stage = stageOf(bed);
    if (stage === 'ripe') {
      const pulse = 0.25 + 0.12 * Math.sin(t / 350);
      ctx.save();
      ctx.strokeStyle = `rgba(245,184,30,${pulse + 0.35})`;
      ctx.lineWidth = 3;
      rr(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
      ctx.stroke();
      ctx.restore();
    }
    drawCrop(ctx, bed.crop, stage, cx, cy, t);
    if (bed.aphids) {
      ctx.fillStyle = '#1c1c1c';
      for (const [dx, dy] of [[-28, -34], [-18, -38], [-24, -28], [-32, -26]]) {
        ctx.beginPath();
        ctx.arc(rect.x + rect.w / 2 + dx + 24, rect.y + 26 + dy + 24, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, 'aphids!', rect.x + rect.w - 8, rect.y + 18, 12, '#ffe08a', 'bold', 'right');
    }
    if (stage !== 'empty') {
      const crop = CROPS[bed.crop];
      text(ctx, `${bed.growth}/${crop.days}`, rect.x + 10, rect.y + rect.h - 24, 13, '#fff', 'bold');
    }
  } else {
    text(ctx, 'empty', cx, cy + 4, 13, 'rgba(255,255,255,0.55)', '', 'center');
  }
  // Moisture bar along the bottom edge.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, rect.w - 16, 5);
  ctx.fillStyle = bed.moisture < 25 ? '#e2701d' : '#3a8dde';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 12, (rect.w - 16) * wet, 5);
  if (hovered) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    rr(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 9);
    ctx.stroke();
    text(ctx, `moisture ${bed.moisture}`, rect.x + rect.w - 10, rect.y + rect.h - 24, 12, '#fff', 'bold', 'right');
  }
}

function drawGardener(ctx, zone, gardener, t) {
  const x = gardener.x;
  const y = gardener.y;
  const bob = Math.sin(t / 500) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs.
  ctx.fillStyle = '#4a3b2c';
  ctx.fillRect(-11, -34, 9, 34);
  ctx.fillRect(2, -34, 9, 34);
  // Body: blue overalls.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, -16, -72, 32, 40, 8);
  ctx.fill();
  // Shirt sleeves.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.arc(-16, -62, 7, 0, Math.PI * 2);
  ctx.arc(16, -62, 7, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -82, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -90, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -92, 11, Math.PI, 0);
  ctx.fill();
  // Arm + watering can.
  const tilt = gardener.pose === 'water' ? -0.5 : 0.15;
  ctx.save();
  ctx.translate(16, -58);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7d9b6a';
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(16, -8);
  ctx.lineTo(13, 8);
  ctx.lineTo(-4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d7d4c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(30, 2);
  ctx.stroke();
  ctx.restore();
  if (gardener.pose === 'water') {
    ctx.fillStyle = 'rgba(58,141,222,0.85)';
    for (let i = 0; i < 3; i++) {
      const fall = ((t / 14 + i * 22) % 66);
      ctx.beginPath();
      ctx.arc(x + 46 + i * 5, y - 46 + fall, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  text(ctx, 'You, the gardener', zone.x + 8, zone.y + zone.h - 8, 12, '#6b5a41', '', 'left');
}

export function render(ctx, view) {
  const L = view.layout;
  const season = SEASONS[view.seasonIdx];
  const t = view.now;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // Sun in the corner.
  ctx.fillStyle = 'rgba(245,184,30,0.9)';
  ctx.beginPath();
  ctx.arc(1210, 26, 18, 0, Math.PI * 2);
  ctx.fill();

  // ---- HUD ----
  ctx.fillStyle = 'rgba(46,36,22,0.92)';
  ctx.fillRect(0, 0, 1280, 64);
  text(ctx, 'Sunpatch Acres', 16, 40, 26, '#ffe9a8', 'bold');
  text(ctx, `${season.name} · Day ${view.day}/${ECONOMY.daysPerSeason}`, 300, 40, 20, '#fff');
  text(ctx, `Coins ${view.purse.coins}c`, 560, 40, 20, '#ffe9a8', 'bold');
  // Watering can charges as droplets.
  text(ctx, 'Can', 700, 40, 18, '#fff');
  for (let i = 0; i < ECONOMY.canMax; i++) {
    const dx = 748 + i * 16;
    if (i < view.can) drop(ctx, dx, 34, 6, '#7cc0ff');
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, 34, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const todayKind = view.forecast[0];
  glyph(ctx, todayKind, 990, 32, 20);
  text(ctx, weatherLabel(todayKind), 1016, 40, 18, '#fff');
  text(ctx, `Year score: ${view.stats.earned}c earned`, 1120, 40, 15, '#d8c9a8', '', 'left');

  // ---- Left rail: tools ----
  text(ctx, 'TOOLS  (keys 1–6, Q cycles)', L.toolsTitle.x, L.toolsTitle.y + 16, 13, '#6b5a41', 'bold');
  for (const tool of L.tools) {
    const active = view.tool === tool.id;
    rr(ctx, tool.x, tool.y, tool.w, tool.h, 8);
    ctx.fillStyle = active ? '#3f6fb5' : PANEL;
    ctx.fill();
    ctx.strokeStyle = active ? '#2c4f80' : PANEL_EDGE;
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, `${tool.key}  ${tool.label}`, tool.x + 12, tool.y + 27, 17, active ? '#fff' : INK, 'bold');
    text(ctx, tool.hint, tool.x + tool.w - 10, tool.y + 27, 12, active ? '#dbe7ff' : '#8a7a5e', '', 'right');
  }

  // ---- Left rail: seed satchel ----
  text(ctx, 'SEED SATCHEL  (click, B buys)', L.satchelTitle.x, L.satchelTitle.y + 16, 13, '#6b5a41', 'bold');
  for (const row of L.satchel) {
    const crop = CROPS[row.id];
    const picked = view.seed === row.id;
    const fav = crop.fav === season.id;
    rr(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fillStyle = picked ? '#fdf0c0' : PANEL;
    ctx.fill();
    ctx.strokeStyle = picked ? '#c98f1b' : PANEL_EDGE;
    ctx.lineWidth = picked ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = crop.bush;
    ctx.beginPath();
    ctx.arc(row.x + 16, row.y + 18, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 30, row.y + 23, 15, INK, 'bold');
    if (fav) star(ctx, row.x + 112, row.y + 18, 7, '#e8a91c');
    text(ctx, `x${view.purse.seeds[row.id]}`, row.x + 132, row.y + 23, 14, INK);
    text(ctx, `${crop.seedCost}c`, row.x + row.w - 10, row.y + 23, 14, '#8a7a5e', '', 'right');
  }
  text(ctx, 'star = sells for more this season', 12, 616, 11, '#8a7a5e');

  // ---- Left rail: basket + sell ----
  panel(ctx, L.basketBox);
  text(ctx, 'HARVEST BASKET', L.basketBox.x + 12, L.basketBox.y + 20, 13, '#6b5a41', 'bold');
  const held = [];
  for (const id of CROP_IDS) {
    if (view.purse.basket[id] > 0) held.push(`${CROPS[id].name} x${view.purse.basket[id]}`);
  }
  text(ctx, held.length ? held.join(' · ').slice(0, 28) : 'empty — harvest ripe beds', L.basketBox.x + 12, L.basketBox.y + 44, 14, INK);
  text(ctx, `worth ${basketWorth(view.purse, season.id)}c today`, L.basketBox.x + 12, L.basketBox.y + 64, 13, '#8a7a5e');
  const sell = L.sellBtn;
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fillStyle = basketTotal(view.purse) > 0 ? '#4e9b3f' : '#9a8f7a';
  ctx.fill();
  text(ctx, 'SELL BASKET  (S)', sell.x + sell.w / 2, sell.y + 26, 17, '#fff', 'bold', 'center');

  // ---- Garden ----
  for (let i = 0; i < view.beds.length; i++) {
    drawBed(ctx, view.beds[i], L.beds[i], view.hoverBed === i, t);
  }

  // ---- Bottom strip: gardener + hints ----
  panel(ctx, L.strip);
  drawGardener(ctx, L.gardenerZone, view.gardener, t);
  const hints = [
    'Plant (1) · Water (2) · Harvest (3) · Spray aphids (4) · Feed (5) · Inspect (6)',
    'B buy seed · S sell basket · R refill can at the well · Space ends the day',
    'Crops need damp soil. Rain soaks beds. Frost stalls all but frostberry.',
  ];
  hints.forEach((line, i) => text(ctx, line, L.hintsZone.x, L.hintsZone.y + 34 + i * 30, 13, '#5a4c34'));

  // ---- Right rail: calendar ----
  text(ctx, "THE WEEK AHEAD", L.weatherTitle.x, L.weatherTitle.y + 16, 13, '#6b5a41', 'bold');
  panel(ctx, L.todayBox);
  glyph(ctx, view.forecast[0], L.todayBox.x + 26, L.todayBox.y + 25, 18);
  text(ctx, `Today: ${weatherLabel(view.forecast[0])}`, L.todayBox.x + 52, L.todayBox.y + 31, 16, INK, 'bold');
  view.forecast.forEach((kind, i) => {
    const row = L.forecast[i];
    const isToday = i === 0;
    rr(ctx, row.x, row.y, row.w, row.h, 7);
    ctx.fillStyle = isToday ? '#fdf0c0' : PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
    glyph(ctx, kind, row.x + 18, row.y + 15, 11);
    text(ctx, isToday ? 'Today' : `Day +${i}`, row.x + 38, row.y + 20, 14, INK, 'bold');
    text(ctx, weatherLabel(kind), row.x + 110, row.y + 20, 14, '#6b5a41');
  });

  // ---- Right rail: contract ----
  panel(ctx, L.contractBox);
  const contract = CONTRACTS[season.id];
  const entry = view.ledger[season.id];
  text(ctx, 'SEASON CONTRACT', L.contractBox.x + 12, L.contractBox.y + 20, 13, '#6b5a41', 'bold');
  text(ctx, contract.text, L.contractBox.x + 12, L.contractBox.y + 44, 15, INK, 'bold');
  text(ctx, `Progress ${entry.have}/${contract.count}  ·  reward ${contract.reward}c`, L.contractBox.x + 12, L.contractBox.y + 66, 13, entry.done ? '#4e9b3f' : INK);
  text(ctx, entry.done ? 'Done — reward paid.' : 'Finish it before the season ends.', L.contractBox.x + 12, L.contractBox.y + 86, 12, entry.done ? '#4e9b3f' : '#8a7a5e');

  // ---- Right rail: well + end day ----
  const well = L.wellBtn;
  rr(ctx, well.x, well.y, well.w, well.h, 8);
  ctx.fillStyle = '#3a8dde';
  ctx.fill();
  text(ctx, 'REFILL CAN AT THE WELL  (R)', well.x + well.w / 2, well.y + 28, 15, '#fff', 'bold', 'center');
  const end = L.endDayBtn;
  rr(ctx, end.x, end.y, end.w, end.h, 8);
  ctx.fillStyle = '#2e2416';
  ctx.fill();
  text(ctx, 'END DAY  (Space)', end.x + end.w / 2, end.y + 28, 16, '#ffe9a8', 'bold', 'center');

  // ---- Right rail: message log ----
  panel(ctx, L.logBox);
  text(ctx, 'GARDEN NOTES', L.logBox.x + 12, L.logBox.y + 20, 12, '#6b5a41', 'bold');
  const recent = view.log.slice(-6);
  recent.forEach((line, i) => {
    text(ctx, line.slice(0, 36), L.logBox.x + 12, L.logBox.y + 42 + i * 20, 12.5, INK);
  });

  // ---- Weather effects over the garden ----
  const g = view.forecast[0];
  if (g === 'rain') {
    ctx.strokeStyle = 'rgba(90,140,200,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = 224 + ((i * 173 + Math.floor(t / 12)) % 760);
      const ry = 76 + ((i * 97 + Math.floor(t / 6)) % 540);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 16);
      ctx.stroke();
    }
  } else if (g === 'heat') {
    ctx.fillStyle = 'rgba(255,150,40,0.08)';
    ctx.fillRect(224, 76, 778, 548);
  } else if (g === 'storm') {
    ctx.fillStyle = 'rgba(40,50,70,0.18)';
    ctx.fillRect(224, 76, 778, 548);
    if (Math.floor(t / 900) % 3 === 0) {
      ctx.fillStyle = 'rgba(245,210,30,0.85)';
      ctx.beginPath();
      ctx.moveTo(600, 76);
      ctx.lineTo(580, 150);
      ctx.lineTo(598, 150);
      ctx.lineTo(578, 220);
      ctx.lineTo(622, 130);
      ctx.lineTo(604, 130);
      ctx.closePath();
      ctx.fill();
    }
  } else if (g === 'frost') {
    ctx.fillStyle = 'rgba(180,215,245,0.20)';
    ctx.fillRect(224, 76, 778, 548);
  }

  // ---- Overlays ----
  if (view.overlay === 'summary') {
    const d = view.overlayData;
    dim(ctx);
    const box = { x: 360, y: 200, w: 560, h: 340 };
    panel(ctx, box);
    text(ctx, `${d.seasonName} — season over`, box.x + 30, box.y + 46, 24, INK, 'bold');
    text(ctx, `Harvested this season: ${d.harvested}`, box.x + 30, box.y + 96, 17, INK);
    text(ctx, `Coins earned: ${d.earned}c`, box.x + 30, box.y + 126, 17, INK);
    text(ctx, d.contractDone ? `Contract done — +${d.reward}c reward.` : 'Contract not finished this time.', box.x + 30, box.y + 156, 17, d.contractDone ? '#4e9b3f' : '#a33d21');
    text(ctx, d.nextSeason ? `Next up: ${d.nextSeason}.` : 'The year is over — see your score!', box.x + 30, box.y + 196, 17, INK);
    text(ctx, 'Click or press Space to continue', box.x + 30, box.y + 280, 15, '#8a7a5e');
  } else if (view.overlay === 'yearend') {
    const d = view.overlayData;
    dim(ctx);
    const box = { x: 340, y: 170, w: 600, h: 400 };
    panel(ctx, box);
    text(ctx, 'A year in Sunpatch Acres', box.x + 30, box.y + 50, 26, INK, 'bold');
    for (let i = 0; i < 3; i++) {
      star(ctx, box.x + 60 + i * 56, box.y + 110, 22, i < d.stars ? '#f5b81e' : '#d8cfba');
    }
    text(ctx, `${d.stars} of 3 stars`, box.x + 250, box.y + 118, 20, INK, 'bold');
    text(ctx, `Crops harvested: ${d.harvested}`, box.x + 30, box.y + 180, 17, INK);
    text(ctx, `Contracts finished: ${d.contractsMet} of 4`, box.x + 30, box.y + 210, 17, INK);
    text(ctx, `Coins in the purse: ${d.coins}c`, box.x + 30, box.y + 240, 17, INK);
    text(ctx, d.stars === 3 ? 'A legendary harvest year!' : d.stars === 2 ? 'A fine year in the garden.' : 'A quiet year — the soil will wait for you.', box.x + 30, box.y + 280, 16, '#6b5a41');
    text(ctx, 'Click or press Space to play again', box.x + 30, box.y + 340, 15, '#8a7a5e');
  }
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(30,22,12,0.5)';
  ctx.fillRect(0, 0, 1280, 800);
}
