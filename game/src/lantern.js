// The player's lantern: a brass lamp with a warm core that drifts toward
// the pointer and answers the arrow keys in the same frame.

import { CONFIG } from './config.js';

export class Lantern {
  constructor() {
    this.x = CONFIG.lantern.startX;
    this.y = CONFIG.lantern.startY;
    this.tx = this.x; // pointer target, in world coordinates
    this.ty = this.y;
    this.invulnerableUntil = 0;
    this.flicker = 0; // animation clock for the flame
  }

  reset() {
    this.x = CONFIG.lantern.startX;
    this.y = CONFIG.lantern.startY;
    this.tx = this.x;
    this.ty = this.y;
    this.invulnerableUntil = 0;
  }

  get radius() {
    return CONFIG.lantern.radius;
  }

  get lightRadius() {
    return CONFIG.lantern.lightRadius;
  }

  isInvulnerable(now) {
    return now < this.invulnerableUntil;
  }

  // dt in seconds, now in game seconds, pointer in canvas CSS pixels.
  update(dt, now, input, toWorld) {
    this.flicker += dt;
    const axes = input.axes();
    if (axes.x !== 0 || axes.y !== 0) {
      const speed = CONFIG.lantern.speed;
      this.x += axes.x * speed * dt;
      this.y += axes.y * speed * dt;
      this.tx = this.x;
      this.ty = this.y;
    } else if (input.pointerActive && input.pointerX !== null) {
      const world = toWorld(input.pointerX, input.pointerY);
      this.tx = world.x;
      this.ty = world.y;
      const k = CONFIG.lantern.smooth;
      this.x += (this.tx - this.x) * k;
      this.y += (this.ty - this.y) * k;
    }
    const margin = 24;
    this.x = Math.max(margin, Math.min(CONFIG.worldWidth - margin, this.x));
    this.y = Math.max(70, Math.min(CONFIG.worldHeight - margin, this.y));
  }
}
