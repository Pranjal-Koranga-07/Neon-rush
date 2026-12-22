/**
 * Definitions for the 5 balanced power-ups in NEON RUSH.
 */

export const POWER_UP_TYPES = {
  SHIELD: 'SHIELD',
  MAGNET: 'MAGNET',
  OVERDRIVE: 'OVERDRIVE',
  DOUBLE_JUMP: 'DOUBLE_JUMP',
  SLOW_MOTION: 'SLOW_MOTION'
};

export const POWER_UPS = {
  [POWER_UP_TYPES.SHIELD]: {
    id: POWER_UP_TYPES.SHIELD,
    name: 'ENERGY SHIELD',
    shortLabel: 'SHIELD',
    description: 'Absorbs one lethal collision',
    color: '#00f5ff',
    glow: 'rgba(0, 245, 255, 0.55)',
    duration: 0, // charge-based until hit
    isChargeBased: true,
    weight: 22,
    textureKey: 'pu_shield',
    hudGlyph: '◈'
  },
  [POWER_UP_TYPES.MAGNET]: {
    id: POWER_UP_TYPES.MAGNET,
    name: 'MAGNET',
    shortLabel: 'MAGNET',
    description: 'Attracts nearby coins and energy',
    color: '#ffe600',
    glow: 'rgba(255, 230, 0, 0.55)',
    duration: 9.0,
    magnetRadius: 290,
    magnetPullSpeed: 680,
    isChargeBased: false,
    weight: 24,
    textureKey: 'pu_magnet',
    hudGlyph: '🧲'
  },
  [POWER_UP_TYPES.OVERDRIVE]: {
    id: POWER_UP_TYPES.OVERDRIVE,
    name: 'OVERDRIVE',
    shortLabel: 'OVERDRIVE',
    description: 'Boosts speed & doubles score',
    color: '#ff6b00',
    glow: 'rgba(255, 107, 0, 0.6)',
    duration: 6.5,
    isChargeBased: false,
    weight: 16,
    textureKey: 'pu_overdrive',
    hudGlyph: '⚡'
  },
  [POWER_UP_TYPES.DOUBLE_JUMP]: {
    id: POWER_UP_TYPES.DOUBLE_JUMP,
    name: 'DOUBLE JUMP',
    shortLabel: '2X JUMP',
    description: 'Allows a second jump mid-air',
    color: '#4dff88',
    glow: 'rgba(77, 255, 136, 0.55)',
    duration: 12.0,
    isChargeBased: false,
    weight: 22,
    textureKey: 'pu_double_jump',
    hudGlyph: '▲▲'
  },
  [POWER_UP_TYPES.SLOW_MOTION]: {
    id: POWER_UP_TYPES.SLOW_MOTION,
    name: 'SLOW MOTION',
    shortLabel: 'SLOW-MO',
    description: 'Slows obstacles temporarily',
    color: '#c06cff',
    glow: 'rgba(192, 108, 255, 0.55)',
    duration: 7.0,
    isChargeBased: false,
    weight: 18,
    textureKey: 'pu_slow_mo',
    hudGlyph: '◷'
  }
};

export const POWER_UP_LIST = Object.values(POWER_UPS);

export const POWER_UP_SPAWN_RULES = {
  firstSpawnMinDistance: 520,
  minSpacingPixels: 1350,
  maxSpacingPixels: 2100,
  warningThresholdSeconds: 2.2
};
