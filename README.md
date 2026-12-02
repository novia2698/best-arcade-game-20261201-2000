# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/novia2698/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/novia2698/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOID SWARM is an original neon arena shooter that runs entirely offline in a desktop browser. You pilot a lone ship against endless waves of drones, weavers, splitters and gunners, chaining kills into combos for multiplied scores, grabbing shield, rapid-fire and spread-shot power-ups, and holding out as the swarm gets faster every wave. Three lives, escalating waves, a game-over screen with your final score and best run — a complete arcade game with no assets and no network: every pixel is drawn on canvas and every sound is synthesised live with WebAudio.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Move with WASD or the arrow keys, aim with the mouse, hold click or Space to fire, P to pause, M to mute. The game needs no network and ships no assets.

## How it is built

- `game/index.html` + `game/style.css` — the page and its chrome.
- `game/src/config.js` — playfield, colours, tuning, enemy roster, wave plans.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/audio.js` — synthesised WebAudio effects and a bass loop.
- `game/src/entities.js` — the player, enemies, bullets, orbs, power-ups, particles.
- `game/src/world.js` — waves, scoring, combos, collisions.
- `game/src/render.js` — all canvas drawing, HUD, title and game-over screens.
- `game/src/shots.js` — deterministic scenes for the screenshots (`?shot=start|play|end`).
- `game/src/main.js` — boot and the main loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.
- `serve.ts` — the local static server used above.
- `shots.json` — the three screenshot scenes and their URLs.

Screenshots in `screenshots/` are real renders of this game's own code, taken in a headless browser from the `?shot=` scenes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bpr1tvsc&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
