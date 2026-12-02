// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, play, and the end-of-day report.
// ?seed=N fixes the weather and the run. ?shot=cover|plant|harvest|rain
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
// ?autotest=1 plays a full day cycle with the real action functions and
// writes PASS/FAIL into #status and document.title for headless checks.
// The autotest is the playtest: it exercises the same code the player uses.
import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_DENY, EVENT_GOLD, EVENT_HARVEST, EVENT_PLANT, EVENT_TILL, EVENT_WATER } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_HARVEST, ACTION_PLANT, ACTION_SELL, ACTION_SHOP, ACTION_TILL, ACTION_WATER, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { cropById } from './crops.js';
import { updatePlayer, walkTo, clampTile } from './player.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autotest = params.get('autotest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
let errors = 0;
window.addEventListener('error', () => {
  errors += 1;
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/**
 * Headless playtest: a full day cycle through the real rules — till, plant,
 * water, grow overnight, harvest a ripe crop, sell the basket, end the day.
 * Writes the verdict where --dump-dom can read it.
 */
function runAutotest() {
  const log = [];
  const check = (name, ok) => log.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    world.reset();
    check('reset day=1', world.state.day === 1);
    check('start gold=40', world.state.gold === 40);
    let events = 0;
    for (let tx = 0; tx < 6; tx += 1) events |= world.tillAt(tx, 0);
    check('till 6 beds', (events & EVENT_TILL) !== 0 && world.state.tiles[0].tilled);
    world.state.selected = 'radish';
    check('plant radish', (world.plantAt(0, 0) & EVENT_PLANT) !== 0);
    world.state.selected = 'carrot';
    check('plant carrot', (world.plantAt(1, 0) & EVENT_PLANT) !== 0);
    check('water bed', (world.waterAt(0, 0) & EVENT_WATER) !== 0);
    check('soil wet after watering', world.state.tiles[0].watered === true);
    check('deny planting untilled', (world.plantAt(9, 4) & EVENT_DENY) !== 0);
    world.endDay();
    check('day advanced to 2', world.state.day === 2);
    check('report landed', world.state.report !== null);
    check('watered radish grew', world.state.tiles[0].growth >= 0.9);
    check('energy refilled', world.state.energy === 100);
    // Force a ripe crop, harvest it, sell it: the whole money loop.
    world.state.tiles[0].growth = 2;
    check('harvest ripe radish', (world.harvestAt(0, 0) & EVENT_HARVEST) !== 0);
    check('basket holds 1', (world.state.harvest.radish ?? 0) === 1);
    const goldBefore = world.state.gold;
    world.sellBasket();
    check('sell pays 9g', world.state.gold === goldBefore + 9);
    // Regrow: a strawberry picked once fruits again instead of vanishing.
    // (Strawberry is a Spring crop, so it can be planted on day 2; tomato
    // is Summer-only and would rightly be refused here.)
    world.state.selected = 'strawberry';
    world.state.seeds.strawberry = 1;
    world.tillAt(3, 0);
    world.plantAt(3, 0);
    world.state.tiles[3].growth = 4;
    world.harvestAt(3, 0);
    check('strawberry regrows after harvest', world.state.tiles[3].crop === 'strawberry');
    world.endDay();
    check('second day ends cleanly', world.state.day === 3 && world.state.report !== null);
    check('no console errors', errors === 0);
  } catch (err) {
    log.push(`FAIL exception: ${err.message}`);
  }
  const failed = log.filter((line) => line.startsWith('FAIL')).length;
  const verdict = failed === 0 ? 'AUTOTEST PASS' : `AUTOTEST FAIL (${failed})`;
  const text = `${verdict} | day=${world.state.day} gold=${world.state.gold} | ${log.join(' ; ')}`;
  announce(text);
  document.title = text;
  window.__testDone = true;
  window.__testResult = text;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let moveCooldown = 0;

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Till with T, plant with Enter, water with Space.');
  }

  function endDayFlow() {
    const events = world.endDay();
    if (events & EVENT_DAY) {
      audio.dayEnd();
      screen = SCREEN_REPORT;
      announce(`Day ${world.state.day - 1} report. Gold earned ${world.state.report.earned}.`);
    }
  }

  function closeReport() {
    if (world.state.dayHarvested > best) {
      best = world.state.dayHarvested;
      saveBest(best);
    }
    world.state.report = null;
    screen = SCREEN_PLAY;
  }

  function doAction(action) {
    const f = world.state.farmer;
    if (action & ACTION_TILL) {
      const e = world.tillAt(f.tx, f.ty);
      if (e & EVENT_TILL) audio.till();
      else audio.deny();
    } else if (action & ACTION_PLANT) {
      const e = world.plantAt(f.tx, f.ty);
      if (e & EVENT_PLANT) audio.plant();
      else audio.deny();
    } else if (action & ACTION_WATER) {
      const e = world.waterAt(f.tx, f.ty);
      if (e & EVENT_WATER) audio.water();
      else audio.deny();
    } else if (action & ACTION_HARVEST) {
      const e = world.harvestAt(f.tx, f.ty);
      if (e & EVENT_HARVEST) audio.harvest();
      else audio.deny();
    } else if (action & ACTION_SHOP) {
      world.state.shopOpen = !world.state.shopOpen;
    } else if (action & ACTION_SELL) {
      const e = world.sellBasket();
      if (e & EVENT_GOLD) audio.coin();
      else audio.deny();
    } else if (action & ACTION_END_DAY) {
      endDayFlow();
    }
  }

  function handleClick(click) {
    if (!click) return;
    audio.unlock();
    // Hotbar seed packets pick a seed.
    if (click.y >= 676 && click.y <= 780 && click.x >= 36 && click.x < 36 + 7 * 102) {
      const index = Math.floor((click.x - 36) / 102);
      const crops = ['radish', 'lettuce', 'carrot', 'corn', 'strawberry', 'tomato', 'pumpkin'];
      if (crops[index]) {
        world.state.selected = crops[index];
        world.state.farmer.tool = 'seed';
      }
      return;
    }
    // Click a bed: walk there, then act with the current tool.
    if (click.y >= GRID.y && click.y < GRID.y + GRID.rows * (GRID.tileH + GRID.gap)) {
      const tx = Math.floor((click.x - GRID.x) / (GRID.tileW + GRID.gap));
      const ty = Math.floor((click.y - GRID.y) / (GRID.tileH + GRID.gap));
      const clamped = clampTile(tx, ty);
      walkTo(world.state.farmer, clamped.tx, clamped.ty);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const seedKey = input.takeSeedKey();
    if (seedKey >= 0 && seedKey < 7) {
      const crops = ['radish', 'lettuce', 'carrot', 'corn', 'strawberry', 'tomato', 'pumpkin'];
      world.state.selected = crops[seedKey];
    }
    handleClick(input.takeClick());
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) {
        audio.unlock();
        startGame();
      }
    } else if (screen === SCREEN_REPORT) {
      if (actions & (ACTION_END_DAY | ACTION_CONFIRM)) closeReport();
    } else {
      doAction(actions);
      // Steering: one tile per key press, with a short repeat delay.
      moveCooldown -= accumulator;
      const dir = input.direction();
      if ((dir.x !== 0 || dir.y !== 0) && moveCooldown <= 0) {
        const f = world.state.farmer;
        const next = clampTile(f.tx + dir.x, f.ty + dir.y);
        if (next.tx !== f.tx || next.ty !== f.ty) {
          walkTo(f, next.tx, next.ty);
          moveCooldown = 0.22;
        }
      }
    }
    while (accumulator >= STEP) {
      world.step(STEP);
      updatePlayer(world.state.farmer, STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, best);
  }

  announce('Emberwick Allotments. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (autotest) {
  // Paint once so the canvas exists, then run the scripted day cycle.
  renderer.draw(world.state, SCREEN_PLAY, 0);
  setTimeout(runAutotest, 300);
} else runGame();
