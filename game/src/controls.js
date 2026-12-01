// Mouse and keyboard for Sunpatch Acres. Clicks resolve through
// the renderer's region list (regions are registered while drawing),
// keys map to tools and shortcuts. This file knows no game rules —
// it only turns gestures into actions.

import { TOOLS } from './tuning.js';
import { wakeAudio } from './sound.js';

export function attachControls(canvas, renderer, state, actions, ui) {
  function pointerToGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = pointerToGame(event);
    const found = renderer.hit(x, y);
    ui.hoverBed = found && found.kind === 'bed' ? found.index : -1;
    canvas.style.cursor = found ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    wakeAudio();
    const { x, y } = pointerToGame(event);
    const found = renderer.hit(x, y);
    if (state.overlay) {
      if (found && found.kind === 'overlay-button') actions.overlayButton();
      return;
    }
    if (!found) return;
    if (found.kind === 'bed') actions.clickBed(found.index);
    else if (found.kind === 'well') actions.clickWell();
    else if (found.kind === 'seed-row') actions.selectSeed(found.cropId);
    else if (found.kind === 'buy-seed') actions.buySeed(found.cropId);
    else if (found.kind === 'tool') actions.selectTool(found.toolId);
    else if (found.kind === 'sell') actions.sell();
    else if (found.kind === 'end-day') actions.endDay();
  });

  window.addEventListener('keydown', (event) => {
    wakeAudio();
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (state.overlay) actions.overlayButton();
      else actions.endDay();
      return;
    }
    if (state.overlay) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      actions.selectTool(tool.id);
      return;
    }
    // Q cycles forward through the tools, for players who would
    // rather not reach for the number row.
    if (event.key === 'q' || event.key === 'Q') {
      const at = TOOLS.findIndex((t) => t.id === state.tool);
      actions.selectTool(TOOLS[(at + 1) % TOOLS.length].id);
      return;
    }
    if (event.key === 'b' || event.key === 'B') actions.buySeed(state.seedId);
    if (event.key === 'r' || event.key === 'R') actions.clickWell();
    if (event.key === 's' || event.key === 'S') actions.sell();
  });
}
