// Wisps: the falling creatures the lantern shepherds. Glow wisps score,
// golden wisps pay five times and light the fever, gloom wisps cost a life.
// Glow wisps inside the lantern's light drift toward it; gloom wisps shy
// away, so the player reads the threat by colour alone.

import { CONFIG } from './config.js';
import { range } from './random.js';

export const WISP_KIND = {
  GLOW: 'glow',
  GOLD: 'gold',
  GLOOM: 'gloom',
};

export class Wisp {
  constructor(kind, x, y, fallSpeed, rng) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.baseX = x; // sway anchor
    this.fallSpeed = fallSpeed;
    this.phase = rng() * Math.PI * 2;
    this.swayAmp = range(rng, 14, CONFIG.wisp.swayAmp);
    this.swayFreq = range(rng, 1.1, CONFIG.wisp.swayFreq);
    this.radius = kind === WISP_KIND.GOLD ? 13 : 10;
    this.age = 0;
    this.charmed = false;
    this.dead = false;
  }

  get points() {
    if (this.kind === WISP_KIND.GOLD) return CONFIG.scoring.gold;
    return CONFIG.scoring.glow;
  }

  update(dt, now, lantern) {
    this.age += dt;
    const sway = Math.sin(now * this.swayFreq * Math.PI + this.phase) * this.swayAmp;
    const dx = lantern.x - this.x;
    const dy = lantern.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.charmed = false;
    if (this.kind !== WISP_KIND.GLOOM && dist < lantern.lightRadius) {
      // Glow and gold wisps are pulled toward the lantern's light.
      this.charmed = true;
      const pull = CONFIG.wisp.charmPull * dt;
      this.x += (dx / (dist || 1)) * pull;
      this.y += (dy / (dist || 1)) * pull;
    } else if (this.kind === WISP_KIND.GLOOM && dist < lantern.lightRadius + 30) {
      // Gloom wisps shy away from the light, so they can be dodged.
      const flee = CONFIG.wisp.gloomFlee * dt;
      this.x -= (dx / (dist || 1)) * flee;
    }
    this.y += this.fallSpeed * dt;
    this.baseX += 0;
    if (!this.charmed) this.x = this.baseX + sway;
  }

  get offBottom() {
    return this.y - this.radius > CONFIG.worldHeight;
  }

  get offSide() {
    return this.x < -40 || this.x > CONFIG.worldWidth + 40;
  }
}

export class WispField {
  constructor(rng) {
    this.rng = rng;
    this.wisps = [];
    this.spawnTimer = 0;
  }

  clear() {
    this.wisps = [];
    this.spawnTimer = 0;
  }

  fallSpeed(wave) {
    return CONFIG.wisp.baseFall + CONFIG.wisp.fallPerWave * (wave - 1);
  }

  spawnInterval(wave) {
    const interval = CONFIG.spawn.baseInterval - CONFIG.spawn.intervalPerWave * (wave - 1);
    return Math.max(CONFIG.spawn.minInterval, interval);
  }

  gloomShare(wave) {
    return Math.min(
      CONFIG.wisp.gloomCap,
      CONFIG.wisp.gloomBase + CONFIG.wisp.gloomPerWave * (wave - 1),
    );
  }

  spawnOne(wave) {
    const roll = this.rng();
    let kind = WISP_KIND.GLOW;
    if (roll < CONFIG.wisp.goldChance) kind = WISP_KIND.GOLD;
    else if (roll < CONFIG.wisp.goldChance + this.gloomShare(wave)) kind = WISP_KIND.GLOOM;
    const x = range(this.rng, 30, CONFIG.worldWidth - 30);
    this.wisps.push(new Wisp(kind, x, -20, this.fallSpeed(wave), this.rng));
  }

  update(dt, now, wave, lantern) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnOne(wave);
      this.spawnTimer = this.spawnInterval(wave);
    }
    for (const wisp of this.wisps) wisp.update(dt, now, lantern);
    this.wisps = this.wisps.filter((wisp) => !wisp.dead && !wisp.offSide);
  }
}
