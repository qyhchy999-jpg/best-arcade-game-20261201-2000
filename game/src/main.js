// Bootstrap: build the game, apply a screenshot pose when the page asks
// for one (?shot=...), and run the loop. The game object is left on the
// window so an automated play-test can read its live state.

import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = new Game(canvas, statusEl);

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  applyShot(game, params);
  // A pose is a still: keep the world ticking so glows shimmer, but do not
  // let the pose drift into a different screen before the screenshot.
  game.render();
} else {
  game.run();
}

window.__glowflock = game;
