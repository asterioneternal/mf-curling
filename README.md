# Frostline Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/asterioneternal/mf-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/asterioneternal/mf-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A 2D curling game for the desktop browser: a sheet seen from above, two teams of
granite stones, a brushed line across the ice, and a full match with ends, hammer
and scoring. Built for the [best-curling-game make.fun bounty](https://make.fun/c/best-curling-game-20261228-2125).

## Play

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. Aim with the mouse — the aiming
line bends from the hack toward the house. Press and hold to charge the power
gauge, release to throw. Hold the space bar (or any drag) to sweep while your
stone runs: sweeping carries the stone farther. The Ember Foxes (AI) answer
every throw.

## Rules implemented

- **Ends** — a match is 6 ends; each team throws 5 stones per end, alternating.
- **Hammer** — the last-stone advantage. The team that scores an end takes the
  hammer in the next; the non-hammer team throws first.
- **Scoring** — after 10 stones, the team with the closest stone to the button
  scores one point per stone of theirs nearer than the opponent's best.
- **Blank end** — no stone in the house scores nothing; the hammer stays.
- **Out of play** — a stone that stops past the back line or off the sheet's far
  edge is removed from the count.

## Structure

```
game/index.html          the page a browser opens
game/src/config.js       sheet geometry, teams, match tunables
game/src/random.js       seedable xorshift RNG (replayable AI throws)
game/src/physics.js      friction, curl drift, elastic stone collisions
game/src/world.js        match flow: ends, hammer, delivery, scoring
game/src/render.js       canvas renderer: pebbled ice, house, stones, HUD
game/src/audio.js        WebAudio synth: stone growl, brush hiss, chimes
game/src/input.js        pointer aim/charge/release, keyboard sweep
game/src/main.js         game loop and the AI opponent
main.ts                  hands the dossier to the grader (Node 22)
serve.ts                 static file server for play-testing
screenshots/             real renders captured in desktop Chrome
vendor/makefun-game.ts   the vendored make.fun dossier builder (unchanged)
```

No assets are loaded over the network: the pebble texture, art and sounds are
generated in code, so the game runs offline from a plain static folder.

## Screenshots

| file | moment |
| --- | --- |
| `1-start.png` | aim view: hack, aiming line, power gauge |
| `2-slide.png` | a Foxes stone mid-slide with its brush trail |
| `3-house.png` | both teams in the house around the button |
| `4-end.png` | scoreboard after the Yetis take three |
