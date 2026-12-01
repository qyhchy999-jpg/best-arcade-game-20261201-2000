// All drawing: the night sky, the wisps, the lantern, the HUD and the
// title / game-over screens. Everything is drawn from code, no images.

import { CONFIG } from './config.js';
import { WISP_KIND } from './wisps.js';
import { range } from './random.js';

const TITLE_FONT = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
const HUD_FONT = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
const SMALL_FONT = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
const BODY_FONT = '20px "Trebuchet MS", Verdana, sans-serif';

// A fixed star field, generated once from a seeded roll.
export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: range(rng, 0, CONFIG.worldWidth),
      y: range(rng, 0, CONFIG.worldHeight),
      r: range(rng, 0.6, 2.2),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.6, 2.0),
    });
  }
  return stars;
}

function glowCircle(ctx, x, y, radius, core, halo) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
  gradient.addColorStop(0, halo);
  gradient.addColorStop(0.35, core);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, now, stars) {
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.worldHeight);
  sky.addColorStop(0, '#0a0f2e');
  sky.addColorStop(0.55, '#101838');
  sky.addColorStop(1, '#070a18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);

  // Slow nebula blobs.
  const nebulae = [
    { x: 180, y: 130, r: 190, color: 'rgba(88, 60, 160, 0.20)' },
    { x: 780, y: 90, r: 160, color: 'rgba(24, 90, 120, 0.18)' },
    { x: 520, y: 480, r: 220, color: 'rgba(140, 80, 40, 0.10)' },
  ];
  for (const nebula of nebulae) {
    const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(nebula.x, nebula.y, nebula.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const star of stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(now * star.speed + star.phase));
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // A faint horizon glow at the bottom of the field.
  const horizon = ctx.createLinearGradient(0, CONFIG.worldHeight - 90, 0, CONFIG.worldHeight);
  horizon.addColorStop(0, 'rgba(255, 200, 90, 0)');
  horizon.addColorStop(1, 'rgba(255, 200, 90, 0.10)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, CONFIG.worldHeight - 90, CONFIG.worldWidth, 90);
}

export function drawWisp(ctx, wisp, now) {
  const pulse = 1 + 0.12 * Math.sin(now * 4 + wisp.phase);
  const r = wisp.radius * pulse;
  if (wisp.kind === WISP_KIND.GLOOM) {
    glowCircle(ctx, wisp.x, wisp.y, r, '#2a1a4a', 'rgba(139, 92, 246, 0.55)');
    ctx.strokeStyle = '#b79cff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r + 3, 0, Math.PI * 2);
    ctx.stroke();
    // Two narrow eyes, so the threat reads at a glance.
    ctx.fillStyle = '#e6dbff';
    ctx.beginPath();
    ctx.arc(wisp.x - 3.5, wisp.y - 1, 1.6, 0, Math.PI * 2);
    ctx.arc(wisp.x + 3.5, wisp.y - 1, 1.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (wisp.kind === WISP_KIND.GOLD) {
    glowCircle(ctx, wisp.x, wisp.y, r, '#fff3c4', 'rgba(255, 190, 46, 0.85)');
    ctx.strokeStyle = '#ffbe2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7a5200';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', wisp.x, wisp.y + 0.5);
    return;
  }
  const halo = wisp.charmed ? 'rgba(255, 215, 106, 0.9)' : 'rgba(255, 215, 106, 0.55)';
  glowCircle(ctx, wisp.x, wisp.y, r, '#fff8e0', halo);
}

export function drawLantern(ctx, lantern, now) {
  const blink = lantern.isInvulnerable(now) && Math.floor(now * 10) % 2 === 0;
  const flicker = 1 + 0.08 * Math.sin(now * 9 + lantern.flicker * 3);
  const lightR = lantern.lightRadius * flicker;

  // The light pool on the ground of the field.
  const pool = ctx.createRadialGradient(lantern.x, lantern.y, 0, lantern.x, lantern.y, lightR);
  pool.addColorStop(0, 'rgba(255, 205, 100, 0.20)');
  pool.addColorStop(0.7, 'rgba(255, 205, 100, 0.07)');
  pool.addColorStop(1, 'rgba(255, 205, 100, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(lantern.x, lantern.y, lightR, 0, Math.PI * 2);
  ctx.fill();

  if (blink) return; // invulnerability blink: the lantern vanishes on alternate beats
  ctx.save();
  ctx.translate(lantern.x, lantern.y);
  // Brass frame.
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(-14, -22, 28, 6);
  ctx.fillRect(-14, 16, 28, 6);
  ctx.fillRect(-16, -18, 4, 36);
  ctx.fillRect(12, -18, 4, 36);
  // Handle.
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -22, 10, Math.PI, 0);
  ctx.stroke();
  // Warm core.
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.55, '#ffcf5e');
  core.addColorStop(1, 'rgba(255, 170, 40, 0.15)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLifeIcons(ctx, lives) {
  for (let i = 0; i < 3; i += 1) {
    const x = 28 + i * 30;
    const y = 34;
    if (i < lives) {
      glowCircle(ctx, x, y, 7, '#fff3c4', 'rgba(255, 190, 46, 0.7)');
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawHud(ctx, state) {
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, large and bright.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = HUD_FONT;
  ctx.fillText(`SCORE ${state.score}`, CONFIG.worldWidth / 2, 40);
  // Lives, top left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = SMALL_FONT;
  ctx.fillText('LIVES', 20, 18);
  drawLifeIcons(ctx, state.lives);
  // Wave, top right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.font = HUD_FONT;
  ctx.fillText(`WAVE ${state.wave}`, CONFIG.worldWidth - 20, 40);
  // Combo under the score.
  if (state.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = state.feverUntil > state.now ? '#ffbe2e' : '#9fe8ff';
    ctx.font = SMALL_FONT;
    ctx.fillText(`COMBO x${state.multiplier}  (${state.combo} in a row)`, CONFIG.worldWidth / 2, 66);
  }
  // Fever bar under the combo line.
  if (state.feverUntil > state.now) {
    const left = state.feverUntil - state.now;
    const width = 160 * (left / CONFIG.scoring.feverSeconds);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffbe2e';
    ctx.font = SMALL_FONT;
    ctx.fillText('FEVER! DOUBLE POINTS', CONFIG.worldWidth / 2, 92);
    ctx.fillStyle = 'rgba(255, 190, 46, 0.3)';
    ctx.fillRect(CONFIG.worldWidth / 2 - 80, 100, 160, 8);
    ctx.fillStyle = '#ffbe2e';
    ctx.fillRect(CONFIG.worldWidth / 2 - 80, 100, Math.max(0, width), 8);
  }
}

export function drawWaveBanner(ctx, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, CONFIG.worldWidth / 2, 220);
  ctx.restore();
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = TITLE_FONT;
  ctx.fillText('GLOWFLOCK', CONFIG.worldWidth / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Shepherd the falling wisps home with your lantern.', CONFIG.worldWidth / 2, 260);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = BODY_FONT;
  ctx.fillText('Catch glow wisps to score. Golden wisps light the fever.', CONFIG.worldWidth / 2, 310);
  ctx.fillText('Gloom wisps cost a life — their purple eyes give them away.', CONFIG.worldWidth / 2, 340);
  ctx.fillText('Miss a glow wisp and your combo resets.', CONFIG.worldWidth / 2, 370);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('MOUSE or ARROW KEYS to move  •  CLICK or ENTER to play', CONFIG.worldWidth / 2, 440);
  if (best > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = SMALL_FONT;
    ctx.fillText(`BEST SCORE ${best}`, CONFIG.worldWidth / 2, 480);
  }
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.68)';
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a7a';
  ctx.font = TITLE_FONT;
  ctx.fillText('GAME OVER', CONFIG.worldWidth / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = HUD_FONT;
  ctx.fillText(`FINAL SCORE  ${state.score}`, CONFIG.worldWidth / 2, 290);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = BODY_FONT;
  ctx.fillText(`You reached WAVE ${state.wave}  •  Best combo x${state.bestCombo}`, CONFIG.worldWidth / 2, 340);
  ctx.fillText(`Glow wisps caught: ${state.caught}  •  Golden: ${state.goldenCaught}`, CONFIG.worldWidth / 2, 372);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('NEW BEST!', CONFIG.worldWidth / 2, 420);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', CONFIG.worldWidth / 2, 470);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = HUD_FONT;
  ctx.fillText('PAUSED — press P to resume', CONFIG.worldWidth / 2, 320);
}
