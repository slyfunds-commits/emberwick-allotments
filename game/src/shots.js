// The screenshot scenes behind ?shot=cover|plant|harvest|rain. Each one sets
// a real position through world.applyStage — the same state the game itself
// uses — so every frame is what a short game really looks like, and the same
// seed always gives the same frame. No scene is painted by hand: the beds,
// the soil, the farmer and the HUD are all the game's own render.
// Shot order is the dossier order: cover first, then planting, harvest, rain.
// Every shot is designed for the contact sheet: the cover at 768x480, the
// rest at ~250px wide, so icons are big and the beds fill the frame.
import { CROPS } from './config.js';
import { SCREEN_PLAY } from './render.js';

function bed(cropId, growth, watered) {
  return { tilled: true, crop: cropId ?? null, growth: growth ?? 0, watered: watered ?? false };
}

function grass() {
  return { tilled: false, crop: null, growth: 0, watered: false };
}

function tilledEmpty(watered) {
  return { tilled: true, crop: null, growth: 0, watered: watered ?? false };
}

/** A 50-tile layout from five rows of ten crop/growth/watered triples. */
function layout(rows) {
  const tiles = [];
  for (const row of rows) for (const cell of row) tiles.push(cell);
  return tiles;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: mid-Summer lush farm. plant: Spring planting with the shop open.
 * harvest: Autumn harvest with the day report. rain: rainy season-shift.
 */
export function stageShot(name, world) {
  if (name === 'plant') {
    // Spring, Day 2: fresh tilled beds, the seed shop open, a few sprouts.
    const rows = [
      [bed('radish', 0.6, true), bed('radish', 0.6, true), bed('lettuce', 0.5, true), bed('lettuce', 0.5, false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), tilledEmpty(false), grass(), grass()],
      [bed('carrot', 0.8, true), bed('carrot', 0.8, false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), tilledEmpty(false), tilledEmpty(false), grass(), grass(), grass()],
      [tilledEmpty(true), tilledEmpty(false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), tilledEmpty(true), tilledEmpty(false), grass(), grass(), grass()],
      [tilledEmpty(false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), grass(), grass(), grass()],
      [tilledEmpty(false), tilledEmpty(false), tilledEmpty(true), tilledEmpty(false), tilledEmpty(false), tilledEmpty(false), grass(), grass(), grass(), grass()],
    ];
    world.applyStage({
      day: 2, gold: 40, energy: 88, weather: 'sun', tomorrow: 'sun',
      seeds: { radish: 4, lettuce: 3, carrot: 2, corn: 0, strawberry: 0, tomato: 0, pumpkin: 0 },
      shopOpen: true, selected: 'lettuce', timeLabel: 'Morning',
      farmer: { tx: 2, ty: 1, tool: 'seed' },
      tiles: layout(rows),
    });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    // Autumn, Day 20: ripe crops everywhere, coin popups, a full basket,
    // and the end-of-day report on screen.
    const ripe = (id) => bed(id, CROPS.find((c) => c.id === id).days, true);
    const rows = [
      [ripe('pumpkin'), ripe('pumpkin'), ripe('tomato'), ripe('tomato'), ripe('corn'), bed('corn', 3.2, true), bed('strawberry', 3.6, false), bed('carrot', 2.6, true), tilledEmpty(true), tilledEmpty(false)],
      [ripe('pumpkin'), bed('pumpkin', 5.5, true), ripe('tomato'), bed('tomato', 4.2, true), ripe('corn'), ripe('strawberry'), bed('strawberry', 2.8, true), ripe('carrot'), tilledEmpty(true), tilledEmpty(true)],
      [bed('pumpkin', 6.2, false), ripe('tomato'), bed('corn', 3.5, true), ripe('corn'), bed('carrot', 2.2, true), ripe('carrot'), bed('pumpkin', 5.8, true), bed('tomato', 4.6, true), tilledEmpty(false), tilledEmpty(false)],
      [ripe('pumpkin'), ripe('tomato'), ripe('corn'), ripe('carrot'), ripe('strawberry'), bed('radish', 2, true), bed('lettuce', 2, true), tilledEmpty(true), tilledEmpty(true), grass()],
      [bed('pumpkin', 6.8, true), bed('tomato', 4.8, true), bed('corn', 3.8, true), bed('carrot', 2.8, true), bed('strawberry', 3.8, true), bed('radish', 1.8, true), tilledEmpty(true), tilledEmpty(false), grass(), grass()],
    ];
    world.applyStage({
      day: 20, gold: 212, energy: 34, weather: 'sun', tomorrow: 'rain',
      seeds: { radish: 1, lettuce: 0, carrot: 3, corn: 1, strawberry: 2, tomato: 1, pumpkin: 2 },
      harvest: { pumpkin: 3, tomato: 4, corn: 2 },
      timeLabel: 'Evening', dayEarned: 84, dayHarvested: 9,
      report: { earned: 84, harvested: 9, forecast: 'Rain — no watering needed!', seasonName: 'Autumn', seasonDay: 6, weather: 'sun' },
      popups: [
        { tx: 0, ty: 0, text: '+55g', color: '#f2c94c' },
        { tx: 3, ty: 1, text: '+30g', color: '#f2c94c' },
        { tx: 5, ty: 0, text: '+24g', color: '#f2c94c' },
      ],
      farmer: { tx: 6, ty: 1, tool: 'can' },
      tiles: layout(rows),
    });
    return { screen: 'report', best: 9 };
  }
  if (name === 'rain') {
    // Rainy season-shift: Summer's last day turns to Autumn in one frame —
    // dark wet soil, rain streaks, and the season-change banner up top.
    // No pumpkins here: they are an Autumn crop and Autumn has only just
    // arrived — the beds still hold Summer's last corn and tomatoes.
    const rows = [
      [bed('corn', 4, true), bed('corn', 3.6, true), bed('tomato', 5, true), bed('tomato', 4.6, true), bed('strawberry', 4, true), bed('strawberry', 3.6, true), bed('carrot', 3, true), bed('carrot', 2.6, true), bed('radish', 2, true), bed('radish', 1.6, true)],
      [bed('corn', 3.2, true), bed('tomato', 4.4, true), bed('tomato', 5, true), bed('strawberry', 3.4, true), bed('carrot', 2.4, true), bed('carrot', 3, true), bed('radish', 1.6, true), tilledEmpty(true), tilledEmpty(true), tilledEmpty(true)],
      [bed('carrot', 1.8, true), bed('carrot', 2.8, true), bed('corn', 3.8, true), bed('strawberry', 4, true), bed('tomato', 4.8, true), bed('radish', 2, true), tilledEmpty(true), tilledEmpty(true), tilledEmpty(true), grass()],
      [bed('radish', 1.4, true), bed('lettuce', 1.6, true), bed('carrot', 2.2, true), bed('corn', 3, true), bed('strawberry', 3.2, true), bed('tomato', 4, true), bed('radish', 2, true), bed('carrot', 3, true), tilledEmpty(true), tilledEmpty(true)],
      [bed('lettuce', 2, true), bed('radish', 1.2, true), bed('carrot', 2.6, true), bed('corn', 3.6, true), bed('strawberry', 4, true), bed('tomato', 5, true), tilledEmpty(true), tilledEmpty(true), grass(), grass()],
    ];
    world.applyStage({
      day: 15, gold: 96, energy: 71, weather: 'rain', tomorrow: 'rain',
      seeds: { radish: 2, lettuce: 0, carrot: 4, corn: 1, strawberry: 1, tomato: 0, pumpkin: 3 },
      harvest: { corn: 1, strawberry: 2 },
      timeLabel: 'Afternoon',
      banner: { text: 'SEASON CHANGE — AUTUMN ARRIVES', t: 0 },
      farmer: { tx: 5, ty: 1, tool: 'can' },
      tiles: layout(rows),
    });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // cover (default): mid-Summer lush farm — beds at 3+ growth stages, the
  // farmer watering with the can in hand, HUD, hotbar and season calendar.
  // Ripe means growth exactly at the crop's days; every bed is worked, all
  // five rows, so the frame is garden wall to wall, not grass with beds.
  const rows = [
    [bed('radish', 2, true), bed('radish', 1.2, true), bed('lettuce', 2, true), bed('lettuce', 1.2, false), bed('carrot', 3, true), bed('carrot', 2.2, true), bed('corn', 4, true), bed('corn', 3, false), bed('tomato', 5, true), bed('tomato', 4, true)],
    [bed('radish', 1.4, false), bed('lettuce', 2, true), bed('lettuce', 0.7, true), bed('carrot', 3, true), bed('carrot', 1.6, false), bed('corn', 4, true), bed('strawberry', 4, true), bed('strawberry', 3, true), bed('tomato', 5, true), bed('tomato', 3.6, true)],
    [bed('radish', 0.9, true), bed('carrot', 3, true), bed('corn', 2.6, true), bed('corn', 4, true), bed('strawberry', 4, true), bed('tomato', 3.8, false), bed('tomato', 5, true), bed('carrot', 2, true), bed('lettuce', 1.5, true), tilledEmpty(true)],
    [bed('lettuce', 1.9, true), bed('carrot', 2.4, true), bed('corn', 3.4, true), bed('strawberry', 2.6, true), bed('tomato', 4.4, true), bed('radish', 1.8, false), bed('lettuce', 0.8, true), bed('carrot', 3, true), bed('corn', 4, true), bed('tomato', 5, true)],
    [bed('radish', 2, true), bed('lettuce', 2, false), bed('carrot', 1.8, true), bed('corn', 3, true), bed('strawberry', 3.6, true), bed('tomato', 4.6, true), bed('radish', 1, true), bed('carrot', 2.8, false), tilledEmpty(true), tilledEmpty(false)],
  ];
  world.applyStage({
    day: 12, gold: 128, energy: 62, weather: 'sun', tomorrow: 'sun',
    seeds: { radish: 3, lettuce: 2, carrot: 4, corn: 2, strawberry: 1, tomato: 1, pumpkin: 0 },
    harvest: { radish: 2, carrot: 1 },
    timeLabel: 'Afternoon', hasCan: true,
    farmer: { tx: 6, ty: 1, tool: 'can', watering: 0.7 },
    tiles: layout(rows),
  });
  return { screen: SCREEN_PLAY, best: 0 };
}
