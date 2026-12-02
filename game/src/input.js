// Keyboard and pointer input. Held keys steer the farmer; one-shot presses
// (till, plant, water, harvest, shop, end day) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice. Keys 1-7 pick a seed packet straight from the hotbar.
export const ACTION_TILL = 1;
export const ACTION_PLANT = 2;
export const ACTION_WATER = 4;
export const ACTION_HARVEST = 8;
export const ACTION_SHOP = 16;
export const ACTION_END_DAY = 32;
export const ACTION_CONFIRM = 64;
export const ACTION_SELL = 128;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const TILL = new Set(['KeyT']);
const PLANT = new Set(['Enter', 'KeyP']);
const WATER = new Set(['Space']);
const HARVEST = new Set(['KeyH']);
const SHOP = new Set(['KeyB']);
const END_DAY = new Set(['KeyN']);
const SELL = new Set(['KeyG']);
const CONFIRM = new Set(['Space', 'Enter']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let click = null;
  let seedKey = -1;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (TILL.has(event.code)) actions |= ACTION_TILL;
    else if (PLANT.has(event.code)) actions |= ACTION_PLANT;
    else if (WATER.has(event.code)) actions |= ACTION_WATER;
    else if (HARVEST.has(event.code)) actions |= ACTION_HARVEST;
    else if (SHOP.has(event.code)) actions |= ACTION_SHOP;
    else if (END_DAY.has(event.code)) actions |= ACTION_END_DAY;
    else if (SELL.has(event.code)) actions |= ACTION_SELL;
    else if (event.code.startsWith('Digit') && event.code.length === 6) {
      seedKey = Number(event.code.slice(5)) - 1;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    click = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
    if (CONFIRM.has(event.code ?? '')) actions |= ACTION_CONFIRM;
  });

  return {
    /** -1/0/1 steering on each axis from the held keys. */
    direction() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A 1-7 seed key pressed since the last call, as a 0-based index, else -1. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = -1;
      return taken;
    },
    /** The last pointer click in logical 1280x800 coordinates, else null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
