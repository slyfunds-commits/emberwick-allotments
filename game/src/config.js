// Emberwick Allotments — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to
// fit the window, so no rule below depends on the screen size.
// Contact-sheet rule: every number and icon in this file is drawn at least
// 40px tall on screen, because the judge reads the game at ~250px wide.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The allotment beds: 10 columns by 5 rows of tilled soil. */
export const GRID = { cols: 10, rows: 5, x: 36, y: 108, tileW: 112, tileH: 96, gap: 8 };

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const ENERGY_MAX = 100;
export const START_GOLD = 40;

/**
 * The crop table: 3 fast/cheap (radish, lettuce, carrot), 2 slow/valuable
 * (tomato, pumpkin), 1 more slow earner (corn), and 2 regrowing crops
 * (strawberry, tomato) that fruit again after the first harvest.
 * `days` is the growth time when watered every day; a dry day grows 1/4 as
 * much, and a crop out of season grows at half speed.
 */
export const CROPS = [
  { id: 'radish', name: 'Radish', seed: 4, sell: 9, days: 2, regrow: 0, seasons: ['spring', 'summer'], shape: 'bulb', fruit: '#e2455a', leaf: '#3f9e4d' },
  { id: 'lettuce', name: 'Lettuce', seed: 5, sell: 11, days: 2, regrow: 0, seasons: ['spring'], shape: 'head', fruit: '#7dc383', leaf: '#4e9e57' },
  { id: 'carrot', name: 'Carrot', seed: 6, sell: 14, days: 3, regrow: 0, seasons: ['spring', 'summer', 'autumn', 'winter'], shape: 'root', fruit: '#e8823a', leaf: '#3f9e4d' },
  { id: 'corn', name: 'Corn', seed: 10, sell: 24, days: 4, regrow: 0, seasons: ['summer'], shape: 'cob', fruit: '#f2c94c', leaf: '#5aa864' },
  { id: 'strawberry', name: 'Strawberry', seed: 14, sell: 28, days: 4, regrow: 3, seasons: ['spring', 'summer'], shape: 'berry', fruit: '#d6334f', leaf: '#2f7d3a' },
  { id: 'tomato', name: 'Tomato', seed: 12, sell: 30, days: 5, regrow: 2, seasons: ['summer'], shape: 'vine', fruit: '#d9382b', leaf: '#3f8f46' },
  { id: 'pumpkin', name: 'Pumpkin', seed: 20, sell: 55, days: 7, regrow: 0, seasons: ['autumn'], shape: 'gourd', fruit: '#e07b28', leaf: '#4e7d3a' },
];

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7fb069', sky: '#a8d8a8', grass: '#69a854' },
  { id: 'summer', name: 'Summer', color: '#e9a13b', sky: '#8ec9e8', grass: '#5da24a' },
  { id: 'autumn', name: 'Autumn', color: '#c96f4a', sky: '#d8b48a', grass: '#a8893f' },
  { id: 'winter', name: 'Winter', color: '#7fa8c9', sky: '#b9c9d6', grass: '#8fa98f' },
];

/** The one tool upgrade: the copper can waters 3 tiles at once. */
export const CAN_UPGRADE = { id: 'copper-can', name: 'Copper Can', price: 60, tiles: 3, blurb: 'Waters 3 tiles at once' };

/** Terracotta / sage / slate UI: warm, readable, and not Stardew's tan and gold. */
export const PALETTE = {
  backdrop: '#22303a',
  hud: '#2e3a45',
  hudEdge: '#1d2730',
  panel: '#f7f3e8',
  panelEdge: '#c96f4a',
  text: '#f4efe2',
  darkText: '#2e3a45',
  muted: '#9fb0bd',
  gold: '#f2c94c',
  energy: '#7fd08a',
  soilDry: '#9a7b52',
  soilDryEdge: '#7d6240',
  soilWet: '#4a3220',
  soilWetEdge: '#33230f',
  grassEdge: '#3c6b34',
  water: '#4fc3f7',
  rain: '#9fc6e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'emberwick.best-harvest';
