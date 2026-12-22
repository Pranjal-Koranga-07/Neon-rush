import { OBSTACLE_DIMS, PLAYER_PHYSICS, SPEED } from '../config/gameConfig.js';
import { computeJumpEnvelope } from './PhysicsSystem.js';

/**
 * Authored, difficulty-classified obstacle pattern generator.
 *
 * Every pattern is defined parametrically from the player's current jump envelope
 * so that gaps, spacing, heights, and reaction windows are mathematically guaranteed
 * to stay fair and passable at every speed tier.
 */

const TIER_ORDER = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function makeCoinArc(startX, endX, baseOffsetY, peakOffsetY, count) {
  const coins = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = startX + (endX - startX) * t;
    const arc = Math.sin(t * Math.PI);
    const offsetY = baseOffsetY + (peakOffsetY - baseOffsetY) * arc;
    coins.push({ x, offsetY, isEnergy: false });
  }
  return coins;
}

/**
 * Each template returns:
 * {
 *   id, tier, length, reactionBuffer,
 *   hazards: [{ type, x, ... }],
 *   gaps: [{ startX, width }],
 *   coins: [{ x, offsetY, isEnergy }]
 * }
 * Coordinates are relative to pattern start (x = 0). offsetY is upward from groundY.
 */
export const PATTERN_TEMPLATES = [
  // ================= EASY =================
  {
    id: 'easy_single_spike_arc',
    tier: 'EASY',
    build(env, speed) {
      const x = Math.max(120, speed * 0.28);
      const length = x + Math.max(220, speed * 0.52);
      return {
        hazards: [
          { type: 'spike', x, width: OBSTACLE_DIMS.spikeWidth, height: OBSTACLE_DIMS.spikeHeight }
        ],
        gaps: [],
        coins: makeCoinArc(x - 85, x + 85, 58, 128, 5)
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'easy_short_block_step',
    tier: 'EASY',
    build(env, speed) {
      const x = 110;
      const w = 110;
      const h = OBSTACLE_DIMS.blockShortHeight;
      return {
        hazards: [{ type: 'block', x, width: w, height: h }],
        gaps: [],
        coins: makeCoinArc(x + 12, x + w - 12, h + 42, h + 58, 3)
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'easy_safe_gap',
    tier: 'EASY',
    build(env, speed) {
      const startX = 110;
      // Keep gap comfortably within 42% of single-jump reach
      const gapW = clamp(env.horizontalRange * 0.36, 98, 175);
      return {
        hazards: [],
        gaps: [{ startX, width: gapW }],
        coins: makeCoinArc(startX - 20, startX + gapW + 20, 62, 134, 4)
      };
    },
    reactionBuffer: 0.50
  },
  {
    id: 'easy_coin_ribbon',
    tier: 'EASY',
    build(env, speed) {
      const x1 = 100;
      const spacing = Math.max(230, env.horizontalRange * 0.85);
      const x2 = x1 + spacing;
      return {
        hazards: [
          { type: 'spike', x: x1, width: OBSTACLE_DIMS.spikeWidth, height: OBSTACLE_DIMS.spikeHeight },
          { type: 'spike', x: x2, width: OBSTACLE_DIMS.spikeWidth, height: OBSTACLE_DIMS.spikeHeight }
        ],
        gaps: [],
        coins: [
          ...makeCoinArc(x1 - 55, x1 + 55, 62, 122, 3),
          ...makeCoinArc(x1 + 95, x2 - 95, 36, 36, 2)
        ]
      };
    },
    reactionBuffer: 0.46
  },

  // ================= MEDIUM =================
  {
    id: 'med_double_spike',
    tier: 'MEDIUM',
    build(env, speed) {
      const x = 120;
      const sw = OBSTACLE_DIMS.spikeWidth;
      const sh = OBSTACLE_DIMS.spikeHeight;
      return {
        hazards: [
          { type: 'spike', x, width: sw, height: sh },
          { type: 'spike', x: x + sw - 4, width: sw, height: sh }
        ],
        gaps: [],
        coins: makeCoinArc(x - 50, x + sw + 50, 72, 146, 5)
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'med_tall_block_high_coins',
    tier: 'MEDIUM',
    build(env, speed) {
      const x = 130;
      const w = 78;
      const h = OBSTACLE_DIMS.blockTallHeight;
      return {
        hazards: [{ type: 'block', x, width: w, height: h }],
        gaps: [],
        coins: [
          ...makeCoinArc(x - 20, x + w + 20, h + 38, h + 70, 4),
          { x: x + w * 0.5, offsetY: h + 86, isEnergy: true }
        ]
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'med_moving_drone_pass',
    tier: 'MEDIUM',
    build(env, speed) {
      const x = 160;
      // Drone hovers above player height when up, passes cleanly with a jump or under when high
      return {
        hazards: [
          {
            type: 'moving',
            x,
            width: OBSTACLE_DIMS.droneWidth,
            height: OBSTACLE_DIMS.droneHeight,
            baseOffsetY: 94,
            amplitudeY: 44,
            frequency: 2.2,
            phase: 0
          }
        ],
        gaps: [],
        coins: makeCoinArc(x - 95, x + 95, 36, 42, 4)
      };
    },
    reactionBuffer: 0.50
  },
  {
    id: 'med_rotating_saw',
    tier: 'MEDIUM',
    build(env, speed) {
      const x = 150;
      return {
        hazards: [
          {
            type: 'saw',
            x,
            radius: OBSTACLE_DIMS.sawRadius,
            offsetY: OBSTACLE_DIMS.sawRadius + 4,
            spinSpeed: 5.5
          }
        ],
        gaps: [],
        coins: makeCoinArc(x - 85, x + 85, 72, 145, 5)
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'med_pulsing_laser',
    tier: 'MEDIUM',
    build(env, speed) {
      const x = 140;
      const w = 135;
      // Overhead pulsing laser barrier — player can run smoothly underneath at ground height
      // OR jump over low beam during OFF window. Clear telegraph!
      return {
        hazards: [
          {
            type: 'laser',
            x,
            width: w,
            height: OBSTACLE_DIMS.laserHeight,
            offsetY: 26,
            cyclePeriod: 2.6,
            activeRatio: 0.46,
            telegraphTime: 0.55,
            phase: 0.2
          }
        ],
        gaps: [],
        coins: makeCoinArc(x - 45, x + w + 45, 84, 138, 5)
      };
    },
    reactionBuffer: 0.50
  },
  {
    id: 'med_gap_and_spike',
    tier: 'MEDIUM',
    build(env, speed) {
      const startX = 110;
      const gapW = clamp(env.horizontalRange * 0.40, 110, 195);
      const spikeX = startX + gapW + Math.max(190, speed * 0.44);
      return {
        hazards: [
          { type: 'spike', x: spikeX, width: OBSTACLE_DIMS.spikeWidth, height: OBSTACLE_DIMS.spikeHeight }
        ],
        gaps: [{ startX, width: gapW }],
        coins: [
          ...makeCoinArc(startX, startX + gapW, 74, 134, 4),
          { x: spikeX, offsetY: 118, isEnergy: false }
        ]
      };
    },
    reactionBuffer: 0.48
  },

  // ================= HARD =================
  {
    id: 'hard_staircase_blocks',
    tier: 'HARD',
    build(env, speed) {
      const x1 = 110;
      const w1 = 96;
      const h1 = 56;
      const x2 = x1 + w1 + clamp(env.horizontalRange * 0.26, 72, 130);
      const w2 = 96;
      const h2 = 104;
      return {
        hazards: [
          { type: 'block', x: x1, width: w1, height: h1 },
          { type: 'block', x: x2, width: w2, height: h2 }
        ],
        gaps: [],
        coins: [
          ...makeCoinArc(x1 + 10, x1 + w1 - 10, h1 + 36, h1 + 48, 2),
          ...makeCoinArc(x2 + 12, x2 + w2 - 12, h2 + 40, h2 + 56, 3),
          { x: x2 + w2 * 0.5, offsetY: h2 + 78, isEnergy: true }
        ]
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'hard_saw_gap_combo',
    tier: 'HARD',
    build(env, speed) {
      const sawX = 140;
      const gapStart = sawX + Math.max(200, speed * 0.44);
      const gapW = clamp(env.horizontalRange * 0.42, 118, 210);
      return {
        hazards: [
          {
            type: 'saw',
            x: sawX,
            radius: OBSTACLE_DIMS.sawRadius,
            offsetY: OBSTACLE_DIMS.sawRadius + 6,
            spinSpeed: -7.2
          }
        ],
        gaps: [{ startX: gapStart, width: gapW }],
        coins: [
          ...makeCoinArc(sawX - 50, sawX + 50, 82, 140, 3),
          ...makeCoinArc(gapStart, gapStart + gapW, 74, 136, 4)
        ]
      };
    },
    reactionBuffer: 0.46
  },
  {
    id: 'hard_drone_spike_weave',
    tier: 'HARD',
    build(env, speed) {
      const x1 = 130;
      const x2 = x1 + Math.max(245, speed * 0.50);
      return {
        hazards: [
          { type: 'spike', x: x1, width: OBSTACLE_DIMS.spikeWidth, height: OBSTACLE_DIMS.spikeHeight },
          {
            type: 'moving',
            x: x2,
            width: OBSTACLE_DIMS.droneWidth,
            height: OBSTACLE_DIMS.droneHeight,
            baseOffsetY: 118,
            amplitudeY: 36,
            frequency: 2.6,
            phase: 1.2
          }
        ],
        gaps: [],
        coins: [
          ...makeCoinArc(x1 - 45, x1 + 45, 72, 128, 3),
          ...makeCoinArc(x2 - 55, x2 + 55, 42, 42, 3)
        ]
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'hard_laser_bridge',
    tier: 'HARD',
    build(env, speed) {
      const x1 = 120;
      const bW = 125;
      const bH = 62;
      const laserX = x1 + bW + Math.max(150, speed * 0.34);
      const laserW = 130;
      return {
        hazards: [
          { type: 'block', x: x1, width: bW, height: bH },
          {
            type: 'laser',
            x: laserX,
            width: laserW,
            height: OBSTACLE_DIMS.laserHeight,
            offsetY: 28,
            cyclePeriod: 2.3,
            activeRatio: 0.44,
            telegraphTime: 0.55,
            phase: 0.5
          }
        ],
        gaps: [],
        coins: [
          ...makeCoinArc(x1 + 10, x1 + bW - 10, bH + 38, bH + 54, 3),
          ...makeCoinArc(laserX + 10, laserX + laserW - 10, 86, 134, 4)
        ]
      };
    },
    reactionBuffer: 0.46
  },

  // ================= EXPERT =================
  {
    id: 'expert_triple_rhythm',
    tier: 'EXPERT',
    build(env, speed) {
      const x1 = 130;
      const step = Math.max(245, speed * 0.47);
      const sw = OBSTACLE_DIMS.spikeWidth;
      const sh = OBSTACLE_DIMS.spikeHeight;
      return {
        hazards: [
          { type: 'spike', x: x1, width: sw, height: sh },
          {
            type: 'saw',
            x: x1 + step,
            radius: OBSTACLE_DIMS.sawRadius,
            offsetY: OBSTACLE_DIMS.sawRadius + 6,
            spinSpeed: 8.2
          },
          { type: 'spike', x: x1 + step * 2, width: sw, height: sh },
          { type: 'spike', x: x1 + step * 2 + sw - 4, width: sw, height: sh }
        ],
        gaps: [],
        coins: [
          { x: x1, offsetY: 120, isEnergy: false },
          { x: x1 + step, offsetY: 138, isEnergy: true },
          { x: x1 + step * 2 + 16, offsetY: 124, isEnergy: false }
        ]
      };
    },
    reactionBuffer: 0.46
  },
  {
    id: 'expert_sky_gap_gauntlet',
    tier: 'EXPERT',
    build(env, speed) {
      const g1 = 110;
      const gapW = clamp(env.horizontalRange * 0.42, 118, 210);
      const bX = g1 + gapW + 46;
      const bW = 138;
      const bH = 60;
      const g2 = bX + bW + 52;
      return {
        hazards: [
          { type: 'block', x: bX, width: bW, height: bH }
        ],
        gaps: [
          { startX: g1, width: gapW },
          { startX: g2, width: gapW * 0.92 }
        ],
        coins: [
          ...makeCoinArc(g1, g1 + gapW, 74, 132, 3),
          ...makeCoinArc(bX + 16, bX + bW - 16, bH + 40, bH + 56, 3),
          { x: g2 + gapW * 0.46, offsetY: 132, isEnergy: true }
        ]
      };
    },
    reactionBuffer: 0.48
  },
  {
    id: 'expert_cyber_corridor',
    tier: 'EXPERT',
    build(env, speed) {
      const x1 = 140;
      const step = Math.max(255, speed * 0.49);
      return {
        hazards: [
          {
            type: 'laser',
            x: x1,
            width: 130,
            height: OBSTACLE_DIMS.laserHeight,
            offsetY: 26,
            cyclePeriod: 2.2,
            activeRatio: 0.45,
            telegraphTime: 0.55,
            phase: 0.0
          },
          {
            type: 'moving',
            x: x1 + step,
            width: OBSTACLE_DIMS.droneWidth,
            height: OBSTACLE_DIMS.droneHeight,
            baseOffsetY: 98,
            amplitudeY: 46,
            frequency: 2.9,
            phase: 0.8
          },
          {
            type: 'saw',
            x: x1 + step * 2,
            radius: OBSTACLE_DIMS.sawRadius,
            offsetY: OBSTACLE_DIMS.sawRadius + 6,
            spinSpeed: -8.5
          }
        ],
        gaps: [],
        coins: [
          ...makeCoinArc(x1 + 10, x1 + 120, 88, 136, 4),
          { x: x1 + step, offsetY: 40, isEnergy: true },
          ...makeCoinArc(x1 + step * 2 - 48, x1 + step * 2 + 48, 86, 138, 3)
        ]
      };
    },
    reactionBuffer: 0.48
  }
];

/**
 * Validates that a generated pattern respects jump height, gap distance,
 * and minimum reaction timing rules.
 */
export function validatePattern(pattern, speed, physics = PLAYER_PHYSICS) {
  const env = computeJumpEnvelope(speed, physics);
  const issues = [];

  for (const gap of pattern.gaps) {
    // Player must be able to clear the gap within 78% of single-jump reach
    const maxSafeGap = env.horizontalRange * 0.78;
    if (gap.width > maxSafeGap) {
      issues.push(
        `Gap width ${gap.width.toFixed(1)}px exceeds safe jump reach ${maxSafeGap.toFixed(1)}px at ${speed}px/s`
      );
    }
    if (gap.width < 60) {
      issues.push(`Gap width ${gap.width.toFixed(1)}px is too narrow`);
    }
  }

  for (const h of pattern.hazards) {
    if (h.type === 'spike' && h.height >= env.maxHeight * 0.8) {
      issues.push(`Spike height ${h.height}px too close to max jump ${env.maxHeight.toFixed(1)}px`);
    }
    if (h.type === 'block' && h.height >= env.maxHeight * 0.86) {
      issues.push(`Block height ${h.height}px exceeds comfortable jump height ${env.maxHeight.toFixed(1)}px`);
    }
    if (h.type === 'saw' && h.offsetY + h.radius >= env.maxHeight * 0.82) {
      issues.push(`Saw top ${(h.offsetY + h.radius).toFixed(1)}px too close to max jump ${env.maxHeight.toFixed(1)}px`);
    }
    if (h.type === 'laser') {
      if (h.activeRatio >= 0.72) {
        issues.push(`Laser active ratio ${h.activeRatio} is unfair`);
      }
      if (h.telegraphTime < 0.35) {
        issues.push(`Laser telegraph time ${h.telegraphTime}s is too short`);
      }
    }
  }

  // Ensure pattern length leaves safe recovery window
  const minSafeRecovery = speed * SPEED.minReactionSeconds;
  if (pattern.recoveryDistance < minSafeRecovery * 0.9) {
    issues.push(
      `Recovery distance ${pattern.recoveryDistance.toFixed(1)}px below min ${minSafeRecovery.toFixed(1)}px`
    );
  }

  return { valid: issues.length === 0, issues };
}

export class ObstaclePatternGenerator {
  constructor() {
    this.lastPatternId = null;
  }

  reset() {
    this.lastPatternId = null;
  }

  getAllowedTiers(currentTierId) {
    const idx = Math.max(0, TIER_ORDER.indexOf(currentTierId));
    return TIER_ORDER.slice(0, idx + 1);
  }

  nextPattern(tierId, speed, physics = PLAYER_PHYSICS) {
    const allowed = this.getAllowedTiers(tierId);
    const tierIdx = TIER_ORDER.indexOf(tierId);

    // Weight slightly toward the player's current tier while still mixing lower tiers for pacing
    const weighted = [];
    for (const tpl of PATTERN_TEMPLATES) {
      const idx = TIER_ORDER.indexOf(tpl.tier);
      if (!allowed.includes(tpl.tier)) continue;
      if (tpl.id === this.lastPatternId) continue;
      const weight = idx === tierIdx ? 4 : idx === tierIdx - 1 ? 2 : 1;
      for (let i = 0; i < weight; i++) weighted.push(tpl);
    }

    const pool = weighted.length > 0 ? weighted : PATTERN_TEMPLATES.slice(0, 3);
    const template = pool[Math.floor(Math.random() * pool.length)];
    this.lastPatternId = template.id;

    return this.buildPattern(template, speed, physics);
  }

  buildPattern(template, speed, physics = PLAYER_PHYSICS) {
    const env = computeJumpEnvelope(speed, physics);
    const raw = template.build(env, speed);

    // Compute furthest right edge of all hazards/gaps
    let maxRight = 0;
    for (const h of raw.hazards) {
      const right =
        h.type === 'saw'
          ? h.x + h.radius
          : h.type === 'spike'
            ? h.x + h.width * 0.5
            : h.x + (h.width || 40);
      if (right > maxRight) maxRight = right;
    }
    for (const g of raw.gaps) {
      if (g.startX + g.width > maxRight) maxRight = g.startX + g.width;
    }

    const recoveryDistance = Math.max(
      210,
      speed * Math.max(SPEED.minReactionSeconds, template.reactionBuffer)
    );

    const pattern = {
      id: template.id,
      tier: template.tier,
      hazards: raw.hazards,
      gaps: raw.gaps,
      coins: raw.coins,
      contentEndX: maxRight,
      recoveryDistance,
      totalLength: maxRight + recoveryDistance
    };

    const validation = validatePattern(pattern, speed, physics);
    if (!validation.valid) {
      // Fail-safe fallback: return a guaranteed safe single spike
      return this.buildPattern(PATTERN_TEMPLATES[0], speed, physics);
    }

    return pattern;
  }
}
