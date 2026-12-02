// The game's rules and state, with no drawing and no browser in it: the tile
// grid, tilling, planting, watering, growth, harvest, the day cycle, energy
// and gold. step() advances the clock; the action functions answer at once
// and return what happened, so the caller can play a sound or pop a label
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns, except the short popup list.
import { CROPS, ENERGY_MAX, GRID, START_GOLD } from './config.js';
import { cropById, inSeason, stageOf } from './crops.js';
import { buyCan, buySeed, canTiles, sellBasket } from './economy.js';
import { createPlayer } from './player.js';
import { forecastText, moistureAfterNight, seasonOf, weatherFor } from './seasons.js';

export const EVENT_TILL = 1;
export const EVENT_PLANT = 2;
export const EVENT_WATER = 4;
export const EVENT_HARVEST = 8;
export const EVENT_DAY = 16;
export const EVENT_GOLD = 32;
export const EVENT_DENY = 64;

const COST = { till: 4, plant: 3, water: 2, harvest: 2 };

function emptyTile() {
  return { tilled: false, crop: null, growth: 0, watered: false, moisture: 0 };
}

export function createWorld(random, seed = 1) {
  const tiles = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) tiles.push(emptyTile());
  const state = {
    seed,
    day: 1,
    gold: START_GOLD,
    energy: ENERGY_MAX,
    seeds: { radish: 3, lettuce: 2, carrot: 2 },
    harvest: {},
    tiles,
    farmer: createPlayer(),
    weather: 'sun',
    tomorrow: 'sun',
    shopOpen: false,
    selected: 'radish',
    report: null,
    banner: null,
    popups: [],
    timeLabel: 'Morning',
    dayEarned: 0,
    dayHarvested: 0,
    hasCan: false,
    actionsTaken: 0,
  };
  state.weather = weatherFor(1, seed);
  state.tomorrow = weatherFor(2, seed);

  function tileIndex(tx, ty) {
    return ty * GRID.cols + tx;
  }

  function tileAt(tx, ty) {
    if (tx < 0 || tx >= GRID.cols || ty < 0 || ty >= GRID.rows) return null;
    return tiles[tileIndex(tx, ty)];
  }

  function addPopup(tx, ty, text, color = '#f2c94c') {
    state.popups.push({ tx, ty, text, color, t: 0 });
    if (state.popups.length > 12) state.popups.shift();
  }

  function spend(cost) {
    if (state.energy < cost) return false;
    state.energy -= cost;
    return true;
  }

  function reset() {
    state.day = 1;
    state.gold = START_GOLD;
    state.energy = ENERGY_MAX;
    state.seeds = { radish: 3, lettuce: 2, carrot: 2 };
    state.harvest = {};
    for (const tile of tiles) {
      tile.tilled = false;
      tile.crop = null;
      tile.growth = 0;
      tile.watered = false;
      tile.moisture = 0;
    }
    state.farmer = createPlayer();
    state.weather = weatherFor(1, seed);
    state.tomorrow = weatherFor(2, seed);
    state.shopOpen = false;
    state.selected = 'radish';
    state.report = null;
    state.banner = null;
    state.popups = [];
    state.timeLabel = 'Morning';
    state.dayEarned = 0;
    state.dayHarvested = 0;
    state.hasCan = false;
    state.actionsTaken = 0;
  }

  /** Till bare grass into a plantable bed. Costs energy, answers at once. */
  function tillAt(tx, ty) {
    const tile = tileAt(tx, ty);
    if (!tile || tile.tilled) return EVENT_DENY;
    if (!spend(COST.till)) return EVENT_DENY;
    tile.tilled = true;
    tile.moisture = 0.2;
    state.actionsTaken += 1;
    return EVENT_TILL;
  }

  /** Plant the selected seed on tilled, empty soil — only in its season. */
  function plantAt(tx, ty) {
    const tile = tileAt(tx, ty);
    const crop = cropById(state.selected);
    if (!tile || !crop || !tile.tilled || tile.crop) return EVENT_DENY;
    if (!inSeason(crop, seasonOf(state.day).id)) {
      addPopup(tx, ty, 'Out of season!', '#e5534b');
      return EVENT_DENY;
    }
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      addPopup(tx, ty, 'No seeds — buy more (B)', '#e5534b');
      return EVENT_DENY;
    }
    if (!spend(COST.plant)) return EVENT_DENY;
    state.seeds[crop.id] -= 1;
    tile.crop = crop.id;
    tile.growth = 0;
    state.actionsTaken += 1;
    return EVENT_PLANT;
  }

  /** Water the farmer's tile (and neighbours with the copper can). */
  function waterAt(tx, ty) {
    const tile = tileAt(tx, ty);
    if (!tile || !tile.tilled) return EVENT_DENY;
    if (!spend(COST.water)) return EVENT_DENY;
    const n = canTiles(state);
    const start = n === 3 ? tx - 1 : tx;
    let watered = 0;
    for (let i = 0; i < n; i += 1) {
      const t = tileAt(start + i, ty);
      if (!t || !t.tilled) continue;
      t.watered = true;
      t.moisture = 1;
      watered += 1;
    }
    if (watered === 0) return EVENT_DENY;
    state.farmer.watering = 0.7;
    state.actionsTaken += 1;
    return EVENT_WATER;
  }

  /** Pick a ripe crop into the basket; regrowing crops fruit again. */
  function harvestAt(tx, ty) {
    const tile = tileAt(tx, ty);
    const crop = tile && tile.crop ? cropById(tile.crop) : null;
    if (!tile || !crop) return EVENT_DENY;
    if (stageOf(tile.growth, crop) < 3) {
      addPopup(tx, ty, 'Not ripe yet', '#e8e2d0');
      return EVENT_DENY;
    }
    if (!spend(COST.harvest)) return EVENT_DENY;
    state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
    state.dayHarvested += 1;
    addPopup(tx, ty, `+1 ${crop.name}`, '#f2c94c');
    if (crop.regrow > 0) {
      // Regrow: the plant stays, back to the growing stage, fruiting again.
      tile.growth = crop.days - crop.regrow;
    } else {
      tile.crop = null;
      tile.growth = 0;
    }
    state.actionsTaken += 1;
    return EVENT_HARVEST;
  }

  /**
   * End the day: crops grow (a full day when watered, a quarter when dry,
   * half speed out of season), soil moisture carries over, rain soaks every
   * bed for free, and the day report lands with gold, harvest and forecast.
   */
  function endDay() {
    const rained = state.weather === 'rain';
    for (const tile of tiles) {
      if (tile.crop) {
        const crop = cropById(tile.crop);
        let gain = tile.watered || rained ? 1 : 0.25;
        if (!inSeason(crop, seasonOf(state.day).id)) gain *= 0.5;
        tile.growth = Math.min(crop.days, tile.growth + gain);
      }
      tile.moisture = moistureAfterNight(tile.moisture, rained);
      tile.watered = tile.moisture > 0.6;
    }
    const oldSeason = seasonOf(state.day);
    state.day += 1;
    const newSeason = seasonOf(state.day);
    state.weather = state.tomorrow;
    state.tomorrow = weatherFor(state.day + 1, seed);
    state.energy = ENERGY_MAX;
    state.timeLabel = 'Morning';
    state.report = {
      earned: state.dayEarned,
      harvested: state.dayHarvested,
      forecast: forecastText(state.tomorrow),
      seasonName: newSeason.name,
      seasonDay: ((state.day - 1) % 7) + 1,
      weather: state.weather,
    };
    state.dayEarned = 0;
    state.dayHarvested = 0;
    if (newSeason.id !== oldSeason.id) {
      state.banner = { text: `SEASON CHANGE — ${newSeason.name.toUpperCase()} ARRIVES`, t: 0 };
    }
    state.actionsTaken += 1;
    return EVENT_DAY;
  }

  /** Advance popups and the season banner; called every fixed step. */
  function step(dt) {
    for (const popup of state.popups) popup.t += dt;
    state.popups = state.popups.filter((popup) => popup.t < 1.6);
    if (state.banner) {
      state.banner.t += dt;
      if (state.banner.t > 5) state.banner = null;
    }
    if (state.actionsTaken > 24) state.timeLabel = 'Afternoon';
    if (state.actionsTaken > 48) state.timeLabel = 'Evening';
    return 0;
  }

  /**
   * Stage a scene for a screenshot: set the day, gold, energy, weather and
   * every tile exactly, through the same state the game itself uses — so a
   * still is always a real position the rules could reach.
   */
  function applyStage(spec) {
    reset();
    if (spec.day !== undefined) state.day = spec.day;
    if (spec.gold !== undefined) state.gold = spec.gold;
    if (spec.energy !== undefined) state.energy = spec.energy;
    if (spec.seeds !== undefined) state.seeds = { ...spec.seeds };
    if (spec.harvest !== undefined) state.harvest = { ...spec.harvest };
    if (spec.weather !== undefined) state.weather = spec.weather;
    if (spec.tomorrow !== undefined) state.tomorrow = spec.tomorrow;
    if (spec.shopOpen !== undefined) state.shopOpen = spec.shopOpen;
    if (spec.selected !== undefined) state.selected = spec.selected;
    if (spec.hasCan !== undefined) state.hasCan = spec.hasCan;
    if (spec.timeLabel !== undefined) state.timeLabel = spec.timeLabel;
    if (spec.report !== undefined) state.report = spec.report;
    if (spec.banner !== undefined) state.banner = spec.banner;
    if (spec.popups !== undefined) state.popups = spec.popups.map((p) => ({ ...p, t: 0 }));
    if (spec.farmer !== undefined) {
      state.farmer.tx = spec.farmer.tx;
      state.farmer.ty = spec.farmer.ty;
      // Place the farmer on the tile's centre, exactly where walking puts him.
      const cx = GRID.x + spec.farmer.tx * (GRID.tileW + GRID.gap) + GRID.tileW / 2;
      const cy = GRID.y + spec.farmer.ty * (GRID.tileH + GRID.gap) + GRID.tileH / 2;
      state.farmer.px = cx;
      state.farmer.py = cy;
      if (spec.farmer.watering) state.farmer.watering = spec.farmer.watering;
      if (spec.farmer.tool) state.farmer.tool = spec.farmer.tool;
    }
    if (spec.tiles) {
      for (let ty = 0; ty < GRID.rows; ty += 1) {
        for (let tx = 0; tx < GRID.cols; tx += 1) {
          const s = spec.tiles[ty * GRID.cols + tx];
          const tile = tiles[ty * GRID.cols + tx];
          if (!s) continue;
          tile.tilled = s.tilled ?? false;
          tile.crop = s.crop ?? null;
          tile.growth = s.growth ?? 0;
          tile.watered = s.watered ?? false;
          tile.moisture = s.moisture ?? (tile.watered ? 1 : 0);
        }
      }
    }
    state.dayEarned = spec.dayEarned ?? 0;
    state.dayHarvested = spec.dayHarvested ?? 0;
  }

  return {
    state,
    reset,
    tileAt,
    tillAt,
    plantAt,
    waterAt,
    harvestAt,
    endDay,
    step,
    applyStage,
    buySeed: (id) => (buySeed(state, id) ? EVENT_GOLD : EVENT_DENY),
    buyCan: () => (buyCan(state) ? EVENT_GOLD : EVENT_DENY),
    sellBasket: () => {
      const sold = sellBasket(state);
      return sold.count > 0 ? EVENT_GOLD : EVENT_DENY;
    },
  };
}
