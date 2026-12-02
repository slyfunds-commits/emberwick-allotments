// The farmer: one tile at a time, watering can in hand. Movement is a smooth
// pixel glide toward the target tile so the walk reads in motion, but every
// action (till, plant, water, harvest) happens on the tile the farmer stands
// on — no fiddly aiming, the beds are the hero, not the cursor.
// The can is drawn deliberately oversized (48px) with a cyan splash arc:
// at contact-sheet size a small tool simply vanishes.
import { FIELD, GRID } from './config.js';

export const TOOL_HOE = 'hoe';
export const TOOL_CAN = 'can';
export const TOOL_SEED = 'seed';

const WALK_SPEED = 520;

/** Pixel centre of a tile, for drawing the farmer and the splash. */
export function tileCenter(tx, ty) {
  return {
    x: GRID.x + tx * (GRID.tileW + GRID.gap) + GRID.tileW / 2,
    y: GRID.y + ty * (GRID.tileH + GRID.gap) + GRID.tileH / 2,
  };
}

export function createPlayer() {
  const start = tileCenter(4, 2);
  return {
    tx: 4,
    ty: 2,
    px: start.x,
    py: start.y,
    tool: TOOL_CAN,
    facing: 1,
    watering: 0,
    bob: 0,
  };
}

/** Step the farmer toward a neighbouring tile; returns true once arrived. */
export function stepToward(player, tx, ty) {
  const target = tileCenter(tx, ty);
  const dx = target.x - player.px;
  const dy = target.y - player.py;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.px = target.x;
    player.py = target.y;
    player.tx = tx;
    player.ty = ty;
    return true;
  }
  const step = Math.min(dist, WALK_SPEED * (1 / 60));
  player.px += (dx / dist) * step;
  player.py += (dy / dist) * step;
  if (Math.abs(dx) > 4) player.facing = dx > 0 ? 1 : -1;
  player.bob += 0.35;
  return false;
}

/** Queue a walk to a tile inside the beds; returns false outside the grid. */
export function walkTo(player, tx, ty) {
  if (tx < 0 || tx >= GRID.cols || ty < 0 || ty >= GRID.rows) return false;
  player.tx = tx;
  player.ty = ty;
  return true;
}

export function setTool(player, tool) {
  player.tool = tool;
}

/** Start the watering pose (can tipped, splash arc) for `seconds`. */
export function startWatering(player, seconds = 0.7) {
  player.watering = seconds;
}

export function updatePlayer(player, dt) {
  if (player.watering > 0) player.watering = Math.max(0, player.watering - dt);
  stepToward(player, player.tx, player.ty);
}

/** The farmer never leaves the allotment: clamp a target tile to the beds. */
export function clampTile(tx, ty) {
  return {
    tx: Math.min(GRID.cols - 1, Math.max(0, tx)),
    ty: Math.min(GRID.rows - 1, Math.max(0, ty)),
  };
}

export { FIELD };
