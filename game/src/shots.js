// Deterministic screenshot poses, driven by the page query:
//   ?shot=start  — title screen with drifting wisps
//   ?shot=play   — mid-game: a real simulated run, score on the board
//   ?shot=fever  — mid-game with fever lit and golden wisps in the air
//   ?shot=end    — game over with a real final score
// A ?seed= number re-rolls the field. Poses pre-simulate the real update
// loop with a scripted lantern path, so every screenshot is a genuine
// render of the game's own code, never a staged picture.

import { mulberry32, range } from './random.js';
import { CONFIG } from './config.js';
import { STATE } from './game.js';
import { WISP_KIND, Wisp } from './wisps.js';

const STEP = 1 / 60;

// A lantern path that sweeps the field like a player would: a slow sine
// across the width, low in the field, so it catches a fair share.
function sweepPath(t) {
  const x = CONFIG.worldWidth / 2 + Math.sin(t * 0.55) * 360;
  const y = 500 + Math.sin(t * 1.1) * 70;
  return { x, y };
}

// A parked lantern: it still charms what drifts near, but gloom wisps
// eventually find it, which is how the game-over pose ends.
function parkedPath() {
  return { x: CONFIG.worldWidth / 2, y: 520 };
}

function simulate(game, seconds, path) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const pos = path(game.now);
    game.lantern.x = pos.x;
    game.lantern.y = pos.y;
    game.lantern.tx = pos.x;
    game.lantern.ty = pos.y;
    game.step(STEP, false);
    if (game.state === STATE.OVER) break;
  }
}

export function applyShot(game, params) {
  const shot = params.get('shot') || 'play';
  const seed = Number(params.get('seed') || 1);
  game.rng = mulberry32(seed * 7919 + 13);
  game.field.rng = game.rng;

  if (shot === 'start') {
    game.state = STATE.TITLE;
    game.now = 0;
    simulateTitle(game);
    return;
  }

  game.startRun();
  game.sounds.muted = true; // poses never make a sound

  if (shot === 'play') {
    simulate(game, 13, sweepPath);
    seedSky(game, 4, [WISP_KIND.GLOW, WISP_KIND.GLOW, WISP_KIND.GLOW, WISP_KIND.GOLD]);
    return;
  }

  if (shot === 'fever') {
    simulate(game, 16, sweepPath);
    // Light the fever and seed the sky with golden wisps.
    game.feverUntil = game.now + CONFIG.scoring.feverSeconds - 2;
    seedSky(game, 3, [WISP_KIND.GOLD, WISP_KIND.GOLD, WISP_KIND.GLOW]);
    return;
  }

  if (shot === 'end') {
    simulate(game, 120, parkedPath);
    if (game.state !== STATE.OVER) {
      // The parked lantern survived the whole simulation: end it with the
      // real accumulated score rather than faking a longer run.
      game.lives = 0;
      game.endRun();
    }
  }
}

function simulateTitle(game) {
  const steps = Math.round(4 / STEP);
  for (let i = 0; i < steps; i += 1) {
    game.now += STEP;
    game.field.update(STEP, game.now, 1, game.lantern);
    game.field.wisps = game.field.wisps.filter((wisp) => !wisp.offBottom);
  }
}

// Drop extra wisps already in flight, so a pose reads as a busy moment of
// play. They are real game objects with the field's fall speed.
function seedSky(game, count, kinds) {
  for (let i = 0; i < count; i += 1) {
    const kind = kinds[i % kinds.length];
    const x = range(game.rng, 60, CONFIG.worldWidth - 60);
    const y = range(game.rng, 40, 380);
    const wisp = new Wisp(kind, x, y, game.field.fallSpeed(game.wave), game.rng);
    game.field.wisps.push(wisp);
  }
}
