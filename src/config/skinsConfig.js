/**
 * Unlockable character skins and light trails.
 * AssetManager reads these definitions to draw distinct geometric avatars.
 */

export const SKINS = [
  {
    id: 'nova_core',
    name: 'NOVA-CORE',
    cost: 0,
    shape: 'diamond_hex',
    primary: '#00f5ff',
    secondary: '#ff2df7',
    core: '#0c0824',
    eye: '#ffe600',
    glow: '#00f5ff',
    tagline: 'Balanced cyber-runner prototype'
  },
  {
    id: 'solar_flare',
    name: 'SOLAR FLARE',
    cost: 75,
    shape: 'prism',
    primary: '#ffe600',
    secondary: '#ff5100',
    core: '#240b05',
    eye: '#ffffff',
    glow: '#ff9500',
    tagline: 'Forged in plasma reactor heat'
  },
  {
    id: 'phantom',
    name: 'PHANTOM',
    cost: 150,
    shape: 'octagon',
    primary: '#c06cff',
    secondary: '#3d5afe',
    core: '#0e0726',
    eye: '#00f5ff',
    glow: '#b44cff',
    tagline: 'Silent stealth interceptor'
  },
  {
    id: 'verdant',
    name: 'VERDANT',
    cost: 250,
    shape: 'shard',
    primary: '#4dff88',
    secondary: '#00d9b5',
    core: '#062018',
    eye: '#ffe600',
    glow: '#4dff88',
    tagline: 'Bio-digital overdrive unit'
  },
  {
    id: 'chrome_zero',
    name: 'CHROME ZERO',
    cost: 400,
    shape: 'bevel_square',
    primary: '#eaf6ff',
    secondary: '#62e4ff',
    core: '#141a32',
    eye: '#ff2df7',
    glow: '#a8f0ff',
    tagline: 'Holographic alloy chassis'
  },
  {
    id: 'apex_prime',
    name: 'APEX PRIME',
    cost: 650,
    shape: 'star_core',
    primary: '#ff2df7',
    secondary: '#ffe600',
    core: '#1a0628',
    eye: '#00f5ff',
    glow: '#ff2df7',
    tagline: 'Champion grade radiant core'
  }
];

export const TRAILS = [
  {
    id: 'pulse_line',
    name: 'PULSE LINE',
    cost: 0,
    style: 'ribbon',
    colors: ['#00f5ff', '#ff2df7'],
    tagline: 'Crisp neon energy ribbon'
  },
  {
    id: 'star_dust',
    name: 'STAR DUST',
    cost: 60,
    style: 'sparks',
    colors: ['#ffe600', '#00f5ff', '#ffffff'],
    tagline: 'Twinkling cyber motes'
  },
  {
    id: 'afterimage',
    name: 'AFTERIMAGE',
    cost: 140,
    style: 'ghost',
    colors: ['#00f5ff', '#c06cff'],
    tagline: 'Phase-shifted silhouettes'
  },
  {
    id: 'plasma_arc',
    name: 'PLASMA ARC',
    cost: 240,
    style: 'zigzag',
    colors: ['#4dff88', '#00f5ff', '#ffe600'],
    tagline: 'Crackling voltage stream'
  },
  {
    id: 'prism_wake',
    name: 'PRISM WAKE',
    cost: 450,
    style: 'rainbow',
    colors: ['#ff2df7', '#ff6b00', '#ffe600', '#4dff88', '#00f5ff', '#c06cff'],
    tagline: 'Full-spectrum synthwave comet'
  }
];

export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

export function getTrailById(id) {
  return TRAILS.find((t) => t.id === id) || TRAILS[0];
}
