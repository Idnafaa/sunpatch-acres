// Sunpatch Acres — mouse and keyboard, translated into game actions.
// This module knows nothing about beds or coins: it turns raw pointer
// and key events into named actions and hands them to main.js.

import { TOOLS } from './tuning.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

export function wireInput(canvas, handlers) {
  function onPointerDown(event) {
    event.preventDefault();
    const point = canvasPoint(canvas, event);
    handlers.onTap(point.x, point.y);
  }
  function onPointerMove(event) {
    const point = canvasPoint(canvas, event);
    handlers.onMove(point.x, point.y);
  }
  function onPointerLeave() {
    handlers.onMove(-1, -1);
  }
  function onKey(event) {
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      handlers.onAction({ kind: 'end' });
      return;
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      return;
    }
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) {
      handlers.onAction({ kind: 'tool', id: tool.id });
      return;
    }
    const lower = key.toLowerCase();
    if (lower === 'q') handlers.onAction({ kind: 'cycle' });
    else if (lower === 'b') handlers.onAction({ kind: 'buy' });
    else if (lower === 's') handlers.onAction({ kind: 'sell' });
    else if (lower === 'r') handlers.onAction({ kind: 'refill' });
    else if (lower === 'm') handlers.onAction({ kind: 'mute' });
    else if (key === 'Escape') handlers.onAction({ kind: 'dismiss' });
  }

  function onContextMenu(event) {
    event.preventDefault();
  }
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('keydown', onKey);

  return function detach() {
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('keydown', onKey);
  };
}
