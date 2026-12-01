// Keyboard and pointer input. One-shot presses (start, pause, water, seed picks) are
// queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. Pointer clicks are queued with their position
// in the garden's logical 1280x720 coordinates.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_WATER = 4;
export const ACTION_SEED_0 = 8;
export const ACTION_SEED_1 = 16;
export const ACTION_SEED_2 = 32;
export const ACTION_SEED_3 = 64;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SEED_KEYS = new Map([
  ['Digit1', ACTION_SEED_0],
  ['Digit2', ACTION_SEED_1],
  ['Digit3', ACTION_SEED_2],
  ['Digit4', ACTION_SEED_3],
]);

export function createInput(target) {
  let actions = 0;
  let clicks = [];

  function logical(event) {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_WATER;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SEED_KEYS.has(event.code)) {
      if (!event.repeat) actions |= SEED_KEYS.get(event.code);
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held is tracked.
  target.addEventListener('pointerdown', (event) => {
    clicks.push(logical(event));
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The clicks since the last call, each {x, y} in logical coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
