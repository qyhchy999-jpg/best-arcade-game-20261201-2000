// All tuning numbers for Glowflock in one place, so the feel can be
// adjusted without touching the game logic.

export const CONFIG = {
  // Logical playfield, scaled to fit the window.
  worldWidth: 960,
  worldHeight: 640,

  lantern: {
    radius: 26, // catch radius around the lantern centre
    lightRadius: 130, // charm radius: glow wisps inside it drift to the lantern
    speed: 560, // px per second on arrow keys
    smooth: 0.28, // pointer follow lerp per frame
    startX: 480,
    startY: 520,
  },

  wisp: {
    baseFall: 72, // px per second at wave 1
    fallPerWave: 11, // extra fall speed per wave
    swayAmp: 26, // sideways sway in px
    swayFreq: 1.6, // sway cycles per second
    charmPull: 260, // px per second a charmed wisp is pulled in
    gloomFlee: 90, // px per second a gloom wisp drifts away from the lantern
    goldChance: 0.07, // share of spawns that are golden
    gloomBase: 0.08, // gloom share at wave 1
    gloomPerWave: 0.02, // extra gloom share per wave, capped below
    gloomCap: 0.26,
  },

  spawn: {
    baseInterval: 1.05, // seconds between spawns at wave 1
    minInterval: 0.42, // fastest spawn interval
    intervalPerWave: 0.07, // interval shrink per wave
  },

  scoring: {
    glow: 10,
    gold: 50,
    comboStep: 5, // every 5 catches the multiplier grows by 1
    comboCap: 4, // highest multiplier
    feverSeconds: 8, // golden wisp fever length
    feverMultiplier: 2,
    catchesPerWave: 12, // catches needed to advance a wave
  },

  lives: 3,
  invulnerableSeconds: 1.2, // grace period after a gloom hit
};
