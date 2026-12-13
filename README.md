# Sunrise Pier — Golden Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/h663244-gif/sunrise-pier-fishing-makefun-v1/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/h663244-gif/sunrise-pier-fishing-makefun-v1/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A warm dawn fishing game on a wooden pier. Cast into the sunrise, watch fish
shadows circle your bobber, strike the moment it plunges, then fight the fish
on a tension meter — hold to reel, ease off when it runs, and keep the needle
in the green or the line snaps. Every catch lands in the log with its weight
and coin value; sell the morning's haul at the harbour shop and upgrade your
rod, bait and lure before noon ends the day. Six species swim these waters,
from humble sardines to the legendary Golden Koi and the mighty Blue Marlin.

## How to play

- **Aim** with the mouse or `↑` / `↓` — the dotted arc previews your cast.
- **Hold SPACE** (or hold the mouse) to charge the power meter, **release**
  to cast. Farther water hides rarer fish.
- Fish shadows circle the bobber and nibble; when it plunges with a red `!`,
  **press SPACE** to strike.
- **Hold** to reel in, **release** to ease tension. Keep the needle in the
  green zone: too tight for too long snaps the line, too slack lets the fish
  shake free.
- **`B`** opens the harbour shop: sell the catch, buy a Carbon Rod (wider
  green zone), Golden Bait (rarer fish) and a Singing Lure (faster bites).
  Keys `1`–`4` or clicks work in the shop.
- The day runs 06:00 to 12:00 as the sun climbs. At noon you get a graded
  summary; **`R`** starts a new dawn with your coins and gear kept.
  **`M`** mutes the synthesised sound effects.

## Layout

- `game/` — the playable game: `index.html` plus plain ES modules in
  `game/src/` (config, random, world, render, input, shots, audio, main).
  No libraries, no network requests, no external assets; it runs offline.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the make.fun game library, copied from the kit.
- `serve.ts` — a tiny local server: `node serve.ts`, then open the printed
  local address in a browser.
- `screenshots/` — four staged renders of the game (cover first), produced
  from the deterministic `?shot=cover|reel|shop|end&seed=1` scenes listed in
  `shots.json`.

## Screenshots

The cover shows a Golden Koi hooked at first light; the others show a Blue
Marlin straining the line, the harbour shop with a Sea Bass still on the
hook, and the noon summary. Each is a real render of the game with the catch
tally, day value and catch log on screen.
