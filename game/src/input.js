// Input: mouse and keyboard, both first-class. The canvas is scaled to fit
// the window, so pointer coordinates are mapped back into the game's
// 1280×800 logical space here, once, and everything downstream thinks in
// logical units. Hit-boxes come from render.js (app.hits): the topmost box
// under the pointer wins, which is how the deck overlay covers the screen
// beneath it.

import { W, H } from './render.js';

export function attachInput(canvas, app, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  function hitAt(x, y) {
    const hits = app.hits || [];
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toLogical(event);
    const hit = hitAt(x, y);
    app.hoverId = hit ? hit.id : null;
    app.hoverRelic = hit && hit.id === 'relic' ? hit.data : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toLogical(event);
    const hit = hitAt(x, y);
    if (hit) handlers.onHit(hit);
    else handlers.onMiss();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.key !== 'Backspace') return;
    handlers.onKey(event);
  });
}
