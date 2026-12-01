# Glowflock

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/qyhchy999-jpg/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/qyhchy999-jpg/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty: shepherd falling glow wisps home with your lantern.

## How to play

Move the lantern with your **mouse** or **arrow keys / WASD**.

- **Glow wisps** (warm white) drift down and are drawn to your lantern's light — catch them to score. Catching in a row builds a combo multiplier.
- **Golden wisps** (star-marked) pay five times as much and light an 8-second **fever** that doubles all points.
- **Gloom wisps** (purple, with narrow eyes) cost a life if they touch the lantern. They shy away from the light, so you can dodge them.
- A glow wisp that slips past the bottom breaks your combo. Every 12 catches the **wave** rises: wisps fall faster, spawn quicker, and more gloom appears.
- You have 3 lives. **P** pauses, **M** mutes, **R** (or click) restarts after game over.

## Play it locally

No build step, no network: everything is static files under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot poses (deterministic, driven by the real game loop):

```sh
# ?shot=start | play | fever | end, with an optional ?seed=
# e.g. http://localhost:8080/?shot=fever&seed=3
```

## Files

- `game/` — the game: `index.html` plus one ES module per job under `src/` (config, audio, input, lantern, wisps, render, game, shots, random).
- `screenshots/` — 4 real renders of the game's own code in headless Chromium (cover first by name).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
