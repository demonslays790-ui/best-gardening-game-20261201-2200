# Sunnypatch Garden — build notes

## What it is
A complete 2D gardening game in plain static files (`game/`, no build step, no network).
You run a 12-plot garden through four seasons of seven days: till beds with the hoe,
plant seeds, water soil that stays wet between days, pull weeds, shoo pests, harvest
ripe crops with the sickle, and sell them at market. Rain waters everything for free;
sunshine dries the soil fast. Every crop has its own season, grow time, yield and price,
so each day is a real choice between planting now and waiting for the season that pays.

## Contents (10 crops, 4 seasons, weather, quests, upgrades)
- **Crops:** Carrot, Lettuce, Tomato, Pumpkin, Strawberry, Corn, Potato, Sunflower,
  Cabbage, Blueberry — different grow times (2–7 days), yields (1–6), seed costs and
  sell values, each loving one or two seasons (out-of-season growth is slower).
- **Seasons & calendar:** Spring, Summer, Autumn, Winter, 7 days each; the top bar shows
  the season, the day of the season and the year, with the current day highlighted.
- **Weather:** Sunny / Cloudy / Rainy, rolled each morning. Rain sets every plot's
  moisture to full and boosts growth; sun dries soil by 38 a day.
- **Soil moisture:** per plot, 0–100, carried between days; dry soil grows at a quarter
  speed. The watering can holds 100 (160 with the Big Can upgrade); click the water
  tank or press R to refill.
- **Pests & weeds:** pests slow a crop to a fifth of its growth until shooed; weeds slow
  it and spread on tilled plots. Both are cleared with the Hand tool.
- **Tools:** Hoe (1), Watering Can (2), Hand (3), Sickle (4), Shovel (5). Clicking an
  untilled plot with the can selected tills and plants in one go.
- **Economy:** seed shop (B) with all 10 crops, harvest basket with sell values and
  Sell All (S), coins in the top bar.
- **Upgrades:** Big Can (60c), Sprinkler (120c, waters every plot each dawn), Scarecrow
  (80c, far fewer pests), Compost Bin (100c, +35% growth).
- **Quests:** six in a row (plant 4, water 6, harvest 5, earn 60, harvest 3 kinds in one
  season, gather 12 — the last repeats), each paying coins, with a progress bar.
- **Day cycle:** End Day (E) grows everything overnight and opens a summary panel —
  what ripened, what was harvested, coins, tomorrow's weather, season changes.

## Controls
- Mouse: click plots, tools, seeds, buttons. Keys: 1–5 tools, E end day, B seed shop,
  S sell all, R refill can, H help, M mute, Space/Enter confirm or start.
- Sounds are tiny WebAudio blips (no audio files); M mutes.

## Source layout (one clear job per file)
- `game/src/config.js` — tuning numbers, palette, layout rectangles, tools/upgrades/quests
- `game/src/crops.js` — the 10 crop definitions, season affinity, growth stages
- `game/src/seasons.js` — season calendar and weather rolls
- `game/src/world.js` — garden state and rules (plots, moisture, quests, economy, day end)
- `game/src/render.js` — all drawing: beds, plants per stage, HUD, panels, modals
- `game/src/input.js` — keyboard and pointer input
- `game/src/sound.js` — WebAudio blips
- `game/src/shots.js` — the four staged screenshot scenes, played through the real rules
- `game/src/main.js` — boot, fixed-step loop, screens, click routing
- `game/src/random.js` — seeded RNG so scenes repeat
- `main.ts` — hand-in program: copies game/ + screenshots/ to /output, writes dossier.json
- `serve.ts` — tiny static server for local play (`node serve.ts` → http://localhost:8080)

## Screenshots (real renders, `?shot=` scenes, seed 1)
- `1-cover.jpg` — Spring Day 7: 4 ripe beds, crops at 11%–81%, watering can in hand,
  full seed pouch and harvest basket, season calendar, 128 coins.
- `2-harvest.jpg` — day-end summary after harvesting 12 crops (Lettuce, Carrot,
  Strawberry), 305 coins, season turning to Summer.
- `3-shop.jpg` — the seed shop open over the garden, all 10 crops with prices.
- `4-rain.jpg` — a rainy morning: rain falling, soil soaked, free watering.

## Verification
- `node --check` clean on every `game/src/*.js` file.
- Interactive smoke test in headless Chrome (`garden-smoke.mjs`, kept outside the repo):
  title → till → plant → water → shop → end day → summary → help, zero page console
  errors. A title-screen click bug found by the test (queued clicks firing as garden
  actions after starting) was fixed in `main.js` and re-tested.
- `node cli/makefun.mjs grade-local --kit <kit> --bot <repo>`: see the result below.

## grade-local result
- `node cli/makefun.mjs grade-local` does NOT run for this competition: the CLI reports
  "its scorer and reference data are not published in the kit, so the house grades it
  from its competition directory". No local gate verdict is available; the house grades
  on submission. Manual checks against RULES.txt all pass instead:
  - game_files: 11 plain files, 0 symlinks, 73,963 bytes total, index.html 849 bytes.
  - references: no http/https, fetch, eval, cookie or external reference anywhere in
    game/ (localStorage is used only for the best-score save, guarded by try/catch).
  - screenshots: 4 JPEGs, each 1280x720, 94–128 KiB (limit 256 KiB).
  - dossier_matches: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes dossier.json
    (707,451 bytes); two runs produce byte-identical output.
  - js_parses: every `game/src/*.js` passes `node --check` and runs error-free in
    headless Chrome (shots + interactive smoke test).
