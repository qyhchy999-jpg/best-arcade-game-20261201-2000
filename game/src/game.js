// Glowflock's state machine, scoring, waves and collisions. The loop is
// split into update() and render() so screenshot poses can pre-simulate
// the game without drawing a frame.

import { CONFIG } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Lantern } from './lantern.js';
import { WispField, WISP_KIND } from './wisps.js';
import { mulberry32 } from './random.js';
import {
  drawBackground,
  drawGameOver,
  drawHud,
  drawLantern,
  drawPaused,
  drawTitle,
  drawWaveBanner,
  drawWisp,
  makeStars,
} from './render.js';

export const STATE = {
  TITLE: 'title',
  PLAY: 'play',
  OVER: 'over',
};

export class Game {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.statusEl = statusEl;
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.state = STATE.TITLE;
    this.paused = false;
    this.now = 0;
    this.rng = mulberry32(20261201);
    this.stars = makeStars(mulberry32(7), 110);
    this.lantern = new Lantern();
    this.field = new WispField(this.rng);
    this.best = this.loadBest();
    this.resetRun();
    this.bannerText = '';
    this.bannerUntil = 0;
    this.lastStatus = '';
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem('glowflock-best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('glowflock-best', String(this.best));
    } catch {
      // Storage may be unavailable; the best score is a nicety, not the game.
    }
  }

  resetRun() {
    this.score = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.combo = 0;
    this.multiplier = 1;
    this.feverUntil = 0;
    this.caught = 0;
    this.goldenCaught = 0;
    this.bestCombo = 0;
    this.waveCatches = 0;
    this.lantern.reset();
    this.field.clear();
    this.bannerText = '';
    this.bannerUntil = 0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.scale = Math.min(this.canvas.width / CONFIG.worldWidth, this.canvas.height / CONFIG.worldHeight);
    this.offsetX = (this.canvas.width - CONFIG.worldWidth * this.scale) / 2;
    this.offsetY = (this.canvas.height - CONFIG.worldHeight * this.scale) / 2;
  }

  // Canvas CSS pixels to world coordinates.
  toWorld(cssX, cssY) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = cssX * dpr;
    const py = cssY * dpr;
    return {
      x: (px - this.offsetX) / this.scale,
      y: (py - this.offsetY) / this.scale,
    };
  }

  get feverActive() {
    return this.now < this.feverUntil;
  }

  currentMultiplier() {
    const base = 1 + Math.min(CONFIG.scoring.comboCap - 1, Math.floor(this.combo / CONFIG.scoring.comboStep));
    return this.feverActive ? base * CONFIG.scoring.feverMultiplier : base;
  }

  startRun() {
    this.sounds.ensure();
    this.resetRun();
    this.state = STATE.PLAY;
    this.paused = false;
    this.sounds.start();
    this.announce('Game started. Catch glow wisps, avoid gloom wisps.');
  }

  endRun() {
    this.state = STATE.OVER;
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.sounds.gameOver();
    this.announce(`Game over. Final score ${this.score}. Wave ${this.wave}.`);
  }

  announce(text) {
    if (this.statusEl && text !== this.lastStatus) {
      this.statusEl.textContent = text;
      this.lastStatus = text;
    }
  }

  catchWisp(wisp) {
    wisp.dead = true;
    if (wisp.kind === WISP_KIND.GOLD) {
      this.goldenCaught += 1;
      this.feverUntil = this.now + CONFIG.scoring.feverSeconds;
      this.sounds.gold();
    }
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.multiplier = this.currentMultiplier();
    const gained = wisp.points * this.multiplier;
    this.score += gained;
    this.caught += 1;
    this.waveCatches += 1;
    if (wisp.kind !== WISP_KIND.GOLD) this.sounds.catch(this.combo);
    if (this.waveCatches >= CONFIG.scoring.catchesPerWave) {
      this.wave += 1;
      this.waveCatches = 0;
      this.bannerText = `WAVE ${this.wave}`;
      this.bannerUntil = this.now + 1.8;
      this.sounds.wave();
    }
  }

  hitGloom(wisp) {
    wisp.dead = true;
    if (this.lantern.isInvulnerable(this.now)) return;
    this.lives -= 1;
    this.combo = 0;
    this.multiplier = this.currentMultiplier();
    this.lantern.invulnerableUntil = this.now + CONFIG.invulnerableSeconds;
    this.sounds.gloom();
    this.announce(`A gloom wisp hit the lantern. ${this.lives} lives left.`);
    if (this.lives <= 0) this.endRun();
  }

  // One fixed step of play. driveLantern false skips input, for screenshot
  // pre-simulation where the pose script moves the lantern itself.
  step(dt, driveLantern = true) {
    this.now += dt;
    if (driveLantern) this.lantern.update(dt, this.now, this.input, (x, y) => this.toWorld(x, y));
    else this.lantern.update(dt, this.now, { axes: () => ({ x: 0, y: 0 }), pointerActive: false }, () => ({ x: 0, y: 0 }));
    this.field.update(dt, this.now, this.wave, this.lantern);
    for (const wisp of this.field.wisps) {
      if (wisp.dead) continue;
      const dist = Math.hypot(wisp.x - this.lantern.x, wisp.y - this.lantern.y);
      if (dist < this.lantern.radius + wisp.radius) {
        if (wisp.kind === WISP_KIND.GLOOM) this.hitGloom(wisp);
        else this.catchWisp(wisp);
      } else if (wisp.offBottom) {
        if (wisp.kind !== WISP_KIND.GLOOM) {
          // A scoring wisp that slips past breaks the combo.
          this.combo = 0;
          this.multiplier = this.currentMultiplier();
        }
        wisp.dead = true;
      }
    }
    this.field.wisps = this.field.wisps.filter((wisp) => !wisp.dead);
  }

  update(dt) {
    if (this.input.wasPressed('m')) {
      const muted = this.sounds.toggleMute();
      this.announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (this.state === STATE.TITLE) {
      this.now += dt;
      this.field.update(dt, this.now, 1, this.lantern);
      // Title wisps are decoration: let the ones that drift off the bottom go.
      this.field.wisps = this.field.wisps.filter((wisp) => !wisp.offBottom);
      if (this.input.wasPressed('enter') || this.input.wasPressed(' ') || this.input.wasClicked()) {
        this.startRun();
      }
      return;
    }
    if (this.state === STATE.OVER) {
      this.now += dt;
      if (this.input.wasPressed('r') || this.input.wasPressed('enter') || this.input.wasClicked()) {
        this.startRun();
      }
      return;
    }
    // PLAY
    if (this.input.wasPressed('p')) {
      this.paused = !this.paused;
      this.announce(this.paused ? 'Paused.' : 'Resumed.');
      return;
    }
    if (this.paused) return;
    this.step(dt, true);
    if (this.score !== this.lastAnnouncedScore) {
      this.lastAnnouncedScore = this.score;
      this.announce(`Score ${this.score}, wave ${this.wave}, ${this.lives} lives.`);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070a18';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);
    drawBackground(ctx, this.now, this.stars);
    for (const wisp of this.field.wisps) drawWisp(ctx, wisp, this.now);
    if (this.state !== STATE.TITLE) drawLantern(ctx, this.lantern, this.now);
    if (this.state === STATE.TITLE) {
      drawLantern(ctx, this.lantern, this.now);
      drawTitle(ctx, this.best);
      return;
    }
    drawHud(ctx, {
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      combo: this.combo,
      multiplier: this.multiplier,
      feverUntil: this.feverUntil,
      now: this.now,
    });
    if (this.bannerUntil > this.now) {
      const alpha = Math.min(1, (this.bannerUntil - this.now) / 0.6);
      drawWaveBanner(ctx, this.bannerText, alpha);
    }
    if (this.state === STATE.OVER) {
      drawGameOver(ctx, {
        score: this.score,
        wave: this.wave,
        bestCombo: this.bestCombo,
        best: this.best,
        caught: this.caught,
        goldenCaught: this.goldenCaught,
      });
    } else if (this.paused) {
      drawPaused(ctx);
    }
  }

  // The main loop: fixed clamp on dt so a background tab cannot jump the game.
  run() {
    let last = performance.now();
    const frame = (t) => {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      this.update(dt);
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  snapshot() {
    return {
      state: this.state,
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      combo: this.combo,
      multiplier: this.multiplier,
      wisps: this.field.wisps.length,
      fever: this.feverActive,
    };
  }
}
