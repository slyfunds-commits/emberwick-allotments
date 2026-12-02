# Emberwick Allotments

A cozy gardening game — till, plant, water, harvest, sell — across four seasons.

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/slyfunds-commits/emberwick-allotments/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/slyfunds-commits/emberwick-allotments/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cozy gardening game for make.fun's "Best Gardening Game" bounty: till the soil, plant seeds, water daily, watch crops grow through four visible stages, harvest, and sell at the seed shop — across four short seasons that reshuffle what grows.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no libraries, no network: vanilla JavaScript + HTML5 Canvas 2D, procedural pixel art drawn in code, WebAudio synth only.

## How it plays

- **Till** with `T`, **plant** the selected seed with `Enter`, **water** with `Space`, **harvest** ripe crops with `H`. Move with arrows or WASD.
- **7 crops** on different schedules: radish and lettuce pay back in 2 days; corn, strawberry and tomato take 4–5 days; pumpkin takes a full week and pays 55g. Strawberry and tomato **regrow** after the first pick.
- **Water and soil carry between days**: a watered bed grows a full day overnight, a dry bed a quarter; wet soil stays damp into the next day.
- **Rain waters for free** — about one day in four — so a rainy day is a day the can stays home.
- **4 seasons, 7 days each**: crops are season-locked, so what you plant now is always a bet on what the season rewards. The season calendar in the HUD shows where you are.
- **Energy** limits what one day holds: you cannot do everything, so you prioritise. End the day with `N` for the report — gold earned, crops harvested, tomorrow's forecast.
- **Seed shop** (`B`): buy better seeds and the copper can (60g, waters 3 tiles at once). Sell the harvest basket with `G`.

## The screenshots

1. **Cover** — mid-Summer lush farm: beds at every growth stage, the farmer watering with the can in hand, HUD, seed hotbar and season calendar.
2. **Spring planting** — fresh tilled beds, the seed shop open, first sprouts.
3. **Autumn harvest** — ripe pumpkins and tomatoes, coin popups, a full basket, and the end-of-day report.
4. **Rainy season-shift** — wet soil, rain, and the Summer-to-Autumn change in one frame.

## Structure

One file, one job: `config.js` (crops, seasons, prices), `crops.js` (growth stages + per-crop art), `seasons.js` (calendar, weather, moisture), `world.js` (tile grid + day cycle), `economy.js` (gold, shop, upgrades), `player.js` (farmer + tools), `input.js`, `render.js`, `audio.js`, `main.js`, `shots.js`.

## The entry

Run it to hand it in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic: the same seed gives the same weather and the same screenshots; two runs produce byte-identical output.

---

<sub>Entered on [make.fun](https://make.fun/?ref=t2zg4r38&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
