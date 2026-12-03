// Mouse and keyboard, turned into commands. The canvas is scaled to the window, so pointer positions
// are mapped back to the 1280x720 logical canvas. Clicks go to the topmost hit box the renderer
// registered this frame; a click on the plot builds with the chosen tool or selects a building.

import { VIEW } from '../config.js';
import { BUILD_ORDER } from '../data/buildings.js';
import { slotAt } from '../render/geometry.js';

export function createInput(canvas, handlers) {
  const pointer = { x: -1, y: -1 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    handlers.hover(p.x < 872 && p.y > 52 && p.y < 640 ? slotAt(p.x, p.y) : null);
  });
  canvas.addEventListener('mouseleave', () => handlers.hover(null));
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.command({ act: 'cancel' });
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = toLogical(event);
    handlers.click(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    let command = null;
    if (key >= '0' && key <= '9') {
      const index = key === '0' ? 9 : Number(key) - 1;
      command = { act: 'tool', value: BUILD_ORDER[index] };
    } else if (key === '-') command = { act: 'tool', value: BUILD_ORDER[10] };
    else if (key === ' ') command = { act: 'pause' };
    else if (key === 'Escape') command = { act: 'cancel' };
    else if (key === 'Enter') command = { act: 'enter' };
    else if (key === 'Tab') command = { act: 'nextTab' };
    else if (key === '+' || key === '=' || key === ']') command = { act: 'faster' };
    else if (key === '[' || key === '_') command = { act: 'slower' };
    else {
      const letter = key.toLowerCase();
      const map = { u: 'upgrade', s: 'stilts', h: 'hire', x: 'demolish', l: 'ledger', m: 'market', b: 'build', k: 'hands', f: 'dismiss', '?': 'help' };
      if (map[letter]) command = { act: map[letter], key: letter };
    }
    if (command) {
      event.preventDefault();
      handlers.command(command);
    }
  });

  return { pointer };
}
