// The economy: gold, the seed shop, selling the harvest basket, and the one
// tool upgrade. Buying is a choice, not a chore: cheap fast crops pay back
// in 2 days, slow crops pay far more, and regrowing crops keep paying after
// the first pick — so what you plant now is always a bet on the season.
// The basket is sold by hand (G or the shop button): selling at the right
// moment, not by accident, is part of the day's plan.
import { CAN_UPGRADE, CROPS } from './config.js';
import { cropById } from './crops.js';

/** The shop's rows: one per crop, with price, payoff days and season badge. */
export function shopItems() {
  return CROPS.map((crop) => ({
    crop,
    price: crop.seed,
    days: crop.days,
    regrow: crop.regrow,
    seasons: crop.seasons,
  }));
}

/** Buy one seed packet if the gold is there; returns true on a sale. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.gold < crop.seed) return false;
  state.gold -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return true;
}

/** Sell the whole harvest basket at once; returns { total, count }. */
export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const [id, n] of Object.entries(state.harvest)) {
    const crop = cropById(id);
    if (!crop || n <= 0) continue;
    total += crop.sell * n;
    count += n;
    state.harvest[id] = 0;
  }
  state.gold += total;
  state.dayEarned += total;
  return { total, count };
}

/** Buy the copper can (waters 3 tiles at once); returns true on a sale. */
export function buyCan(state) {
  if (state.hasCan || state.gold < CAN_UPGRADE.price) return false;
  state.gold -= CAN_UPGRADE.price;
  state.hasCan = true;
  return true;
}

/** How many tiles one watering action soaks: 1, or 3 with the copper can. */
export function canTiles(state) {
  return state.hasCan ? CAN_UPGRADE.tiles : 1;
}

/** Total seeds held, for the hotbar count. */
export function seedCount(state) {
  return Object.values(state.seeds).reduce((sum, n) => sum + n, 0);
}

/** Total crops in the harvest basket, for the crate count. */
export function basketCount(state) {
  return Object.values(state.harvest).reduce((sum, n) => sum + n, 0);
}
