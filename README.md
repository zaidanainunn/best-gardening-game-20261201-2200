# Kebun Senja — Dusk Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zaidanainunn/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zaidanainunn/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Kebun Senja (Dusk Garden)** — an original gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

You keep a garden for one full year: 12 beds, 4 seasons × 7 days, 6 crops.
Plant in daylight, harvest at dusk — and one berry only grows at night.

## How it plays

- **One rule, ten seconds:** hoe a bed (1), plant a seed (3), water it (2),
  harvest it ripe (4). Mastering it takes a year: crops pay off on different
  schedules, water and soil carry between days, and every season rewards
  different crops.
- **Seasons bend the choice:** spring rewards radish and carrot, summer
  tomato and strawberry, autumn pumpkin; winter frost slows everything
  except the night-growing Glowberry. The season calendar on screen is the
  strategy — plant now, or wait for the season that pays.
- **A real day:** the sun crosses the sky in 120 seconds; rain waters free,
  drought dries the soil, snails eat your crops if you let them. Sleep (T)
  ends the day cleanly with a summary, and the next morning brings new
  weather and new orders from the villagers.
- **Six crops:** Lobak (2 days), Wortel (3), Tomat (4), Stroberi (5),
  Beri Kunang (5, night only, glows), Labu (7). Compost from wilted crops
  boosts growth 1.5x. Orders pay 1.5x the market price.
- **Score** is coins earned + harvests + seasons completed. Finish the year
  and the harvest festival shows your final score.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Static files only — `game/` plays in desktop Chrome with no network. Sounds
are synthesised in code (WebAudio), art is drawn in code. No assets are
downloaded.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — crops, seasons, weather, economy, layout
- `game/src/random.js` — seeded random numbers (mulberry32)
- `game/src/world.js` — rules and state (beds, growth, orders, score)
- `game/src/render.js` — every pixel: golden-hour world, HUD, screens
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|market|festival`)
- `game/src/main.js` — fixed-timestep loop and wiring
