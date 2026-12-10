# When the Mountain Calls — an ASCII roguelike

[![When the Mountain Calls](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ChristaNavisa/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ChristaNavisa/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII, where the map reads at a glance
and the decisions come from the gear you carry. One adventurer, shown as `@`, crosses
a seeded mountain pass of nine connected regions, one keyboard turn at a time.

Each seed sets a single quest: recover the Sun Relic, break the Stone Curse, or drive
out the Pale Beast. A true clue points the way, the gear you find gets you past the
danger, and the pass is changed when you turn back through it. Death ends the run.

## The tactical choice

The game is judged first on whether an ordinary encounter offers a real tactical
choice. A Stonefang patrol is not a boss and not a set piece: when one blocks the
pass you choose — fight it (cheap with a Spear, bloody without one), set a snare
(silent and safe, but it spends one of your few snares), or slip past (free with
the Grey Cloak, a 50/50 gamble without it). Every choice changes HP, gear, and
turns, and the log shows how it ended.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Move with arrows or WASD. `g` picks things up, `x` uses the goal, `h` eats herbs,
`.` waits. The hand-in program is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the kit's game library.

## Layout

- `game/index.html` — the page, a canvas and one module script.
- `game/src/config.js` — layout, colours, regions, quests, gear.
- `game/src/random.js` — the seeded generator (mulberry32).
- `game/src/world.js` — the nine regions, the quest, the encounters, the changing pass.
- `game/src/render.js` — the ASCII map, the HUD, the encounter / title / end screens.
- `game/src/input.js` — one key, one turn.
- `game/src/shots.js` — screenshot scenes: real play, driven forward by an autopilot.
- `game/src/main.js` — the state machine and the loop.

Art is original ASCII drawn by the game's own code. No borrowed game, no fork, no
port. Built for the make.fun bounty "When the Mountain Calls: The ASCII Roguelike".
