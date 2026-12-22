/**
 * Central configuration for NEON RUSH.
 * Keeping physics, difficulty, and palette constants in one place makes
 * balancing and visual theming fast and predictable.
 */

export const PALETTE = {
  skyTop: '#070518',
  skyMid: '#150a36',
  skyHorizon: '#2a0f55',
  cyan: '#00f5ff',
  cyanDark: '#008ea8',
  magenta: '#ff2df7',
  hazard: '#ff2a6d',
  hazardCore: '#ff8fab',
  yellow: '#ffe600',
  lime: '#4dff88',
  violet: '#c06cff',
  orange: '#ff6b00',
  deckTop: '#161136',
  deckBody: '#0c0824',
  white: '#f4f8ff',
  muted: '#9ea6d1'
};

export const WORLD = {
  baseWidth: 1280,
  baseHeight: 720,
  groundRatio: 0.78, // Ground sits at 78% of viewport height
  playerScreenXRatio: 0.22, // Player horizontal anchor on desktop
  playerScreenXRatioMobile: 0.20,
  playerSize: 44,
  metersPerPixel: 0.04 // 25 px = 1m for punchy distance numbers
};

export const PLAYER_PHYSICS = {
  gravity: 2350, // px/s^2
  fallGravityMultiplier: 1.18, // slightly snappier descent
  jumpVelocity: -840, // px/s upward (max height ~150px)
  doubleJumpVelocity: -780, // px/s for airborne jump
  jumpCutMultiplier: 0.54, // cuts upward vel on early release for low hops
  coyoteTime: 0.105, // seconds after leaving edge where jump still works
  jumpBufferTime: 0.125, // seconds before landing where jump is queued
  maxFallSpeed: 1380,
  hitboxInsetX: 9, // forgiving horizontal inset inside 44x44 sprite
  hitboxInsetTop: 7,
  hitboxInsetBottom: 4
};

export const SPEED = {
  base: 390, // starting px/s
  max: 790, // max natural speed before Overdrive
  rampPerSecond: 6.2, // gentle acceleration curve
  slowMoFactor: 0.58,
  overdriveFactor: 1.30,
  minReactionSeconds: 0.44, // fairness floor for pattern validation
  spawnLeadPixels: 160 // spawn patterns past right screen edge
};

export const DIFFICULTY_TIERS = [
  { id: 'EASY', label: 'EASY', minDistance: 0, baseMultiplier: 1.0, color: '#4dff88' },
  { id: 'MEDIUM', label: 'MEDIUM', minDistance: 220, baseMultiplier: 1.5, color: '#00f5ff' },
  { id: 'HARD', label: 'HARD', minDistance: 620, baseMultiplier: 2.0, color: '#ffe600' },
  { id: 'EXPERT', label: 'EXPERT', minDistance: 1200, baseMultiplier: 3.0, color: '#ff2df7' }
];

export const SCORE = {
  coinPoints: 25,
  energyOrbPoints: 60,
  overdriveBonusMultiplier: 2.0,
  distancePointsPerMeter: 1.0
};

export const OBSTACLE_DIMS = {
  spikeWidth: 38,
  spikeHeight: 40,
  blockWidth: 58,
  blockShortHeight: 58,
  blockTallHeight: 88,
  sawRadius: 24,
  droneWidth: 46,
  droneHeight: 32,
  laserWidth: 160,
  laserHeight: 16,
  coinRadius: 13,
  powerUpRadius: 20
};

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAMEOVER: 'GAMEOVER'
};
