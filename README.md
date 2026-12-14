[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lugasprahara/monsoon-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lugasprahara/monsoon-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Monsoon Banner — Archipelago Tactics

A complete turn-based tactics game in the browser. A five-person banner-company
defends terraced island villages from the Ash Raiders through monsoon season:
deep teal sea, emerald rice terraces, gold banners, coral-red raiders, and rain
that never quite stops.

## The game

- **4-mission campaign** — rout the raiders on the terraces, defend the village
  granary for 5 rounds, break the Ash Captain in the bell ruin, then raise the
  banner under the volcano. Between missions, pick 1 of 3 squad upgrades;
  wounded survivors carry their HP forward (and mend a little on the road).
- **Skirmish mode** — a procedurally seeded island with a river channel and two
  bridges, for a quick one-off battle.
- **Initiative turns** — units act one at a time in speed order, shown as
  portrait chips across the top. Move along blue tiles with a path preview,
  then attack, use an ability, or wait — or strike first and give up the move.
- **Honest forecasts** — damage, hit chance, lethality and counterattack are
  shown before you confirm. Undo a move any time before acting.
- **Five classes** — Spear Keeper (countering front line, Piercing Thrust),
  Kite Archer (range 2–3, Kite Rain), Tide Caller (healer with a water bolt),
  Ember Smith (3×3 Cinder Bomb), Banner Runner (fast, rallies neighbours).
- **Four enemy kinds** — Ash Raider, Cinder Archer, Ash Brute and the Ash
  Captain, whose AI scores damage, kills, wounded targets, terrain and counter
  risk, hunts your healer, falls back when hurt, and calls Emberfall on
  clustered squads.
- **Terrain matters** — bamboo +20% evasion, ruins and villages +2 defence,
  hills extend ranged reach, villages heal each round, deep water is
  impassable except by bridge, ash fields leave you exposed.
- Synthesised WebAudio sound (rain bed, strikes, heals, victory) — no audio
  files, no libraries, no network. Everything is drawn with canvas vectors.

## How to play

Mouse: click blue tiles to move, click a foe in range to preview the attack,
then Confirm. Buttons cover Attack / Ability / Wait / Undo / Help / Sound.

Keyboard: WASD or arrows move the cursor, Enter/Space confirms, Q ability,
E wait, U undo, Esc cancel, Tab cycles the squad, R restarts the mission,
H help overlay, M mute.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Screenshot scenes:
`?shot=cover|battle|ability|victory&seed=7`.

## Layout

- `game/index.html` — canvas shell
- `game/src/config.js` — classes, enemies, missions, terrain, palette
- `game/src/random.js` — seeded RNG (reproducible battles and screenshots)
- `game/src/world.js` — simulation: turns, movement, combat, abilities, AI
- `game/src/render.js` — all drawing: seascape, board, units, HUD, screens
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio synth and rain ambience
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and main loop
- `main.ts` — make.fun hand-in (copies `game/` + `screenshots/`, writes the dossier)
- `serve.ts` — tiny local static server on port 8080
- `shots.json` — the four screenshot scenes
- `vendor/makefun-game.ts` — vendored make.fun library, unchanged
