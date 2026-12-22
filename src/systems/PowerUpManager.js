import { POWER_UP_LIST, POWER_UP_SPAWN_RULES, POWER_UP_TYPES, POWER_UPS } from '../config/powerUpsConfig.js';
import { SPEED } from '../config/gameConfig.js';

/**
 * Manages active state, duration/charge tracking, expiration warnings,
 * and balanced spawning selection for all 5 power-ups.
 */
export class PowerUpManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.shieldCharges = 0;
    this.timers = {
      [POWER_UP_TYPES.MAGNET]: 0,
      [POWER_UP_TYPES.OVERDRIVE]: 0,
      [POWER_UP_TYPES.DOUBLE_JUMP]: 0,
      [POWER_UP_TYPES.SLOW_MOTION]: 0
    };
    this.lastSpawnedType = null;
    this.onExpireCallback = null;
  }

  setOnExpire(cb) {
    this.onExpireCallback = cb;
  }

  activate(type) {
    const def = POWER_UPS[type];
    if (!def) return null;

    if (type === POWER_UP_TYPES.SHIELD) {
      this.shieldCharges = 1;
      return def;
    }

    // Refresh duration cleanly without runaway infinite stacking
    this.timers[type] = def.duration;

    // Slight balance: activating Overdrive overrides Slow Motion and vice versa
    if (type === POWER_UP_TYPES.OVERDRIVE && this.timers[POWER_UP_TYPES.SLOW_MOTION] > 0) {
      this.timers[POWER_UP_TYPES.SLOW_MOTION] = 0;
    } else if (type === POWER_UP_TYPES.SLOW_MOTION && this.timers[POWER_UP_TYPES.OVERDRIVE] > 0) {
      this.timers[POWER_UP_TYPES.OVERDRIVE] = 0;
    }

    return def;
  }

  hasShield() {
    return this.shieldCharges > 0;
  }

  consumeShield() {
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      return true;
    }
    return false;
  }

  isActive(type) {
    if (type === POWER_UP_TYPES.SHIELD) return this.shieldCharges > 0;
    return (this.timers[type] || 0) > 0;
  }

  getSpeedMultiplier() {
    if (this.isActive(POWER_UP_TYPES.OVERDRIVE)) return SPEED.overdriveFactor;
    if (this.isActive(POWER_UP_TYPES.SLOW_MOTION)) return SPEED.slowMoFactor;
    return 1.0;
  }

  getMagnetRadius() {
    return this.isActive(POWER_UP_TYPES.MAGNET)
      ? POWER_UPS[POWER_UP_TYPES.MAGNET].magnetRadius
      : 0;
  }

  getMagnetPullSpeed() {
    return POWER_UPS[POWER_UP_TYPES.MAGNET].magnetPullSpeed;
  }

  update(dt) {
    for (const type of Object.keys(this.timers)) {
      if (this.timers[type] > 0) {
        this.timers[type] -= dt;
        if (this.timers[type] <= 0) {
          this.timers[type] = 0;
          if (this.onExpireCallback) this.onExpireCallback(type);
        }
      }
    }
  }

  /**
   * Weighted random pick that avoids repeating the exact same power-up twice
   * and reduces Shield weight if the player already holds a charge.
   */
  pickSpawnType() {
    const weighted = [];
    for (const p of POWER_UP_LIST) {
      if (p.id === this.lastSpawnedType) continue;
      if (p.id === POWER_UP_TYPES.SHIELD && this.shieldCharges > 0) continue;
      const w = p.weight;
      for (let i = 0; i < w; i++) weighted.push(p.id);
    }
    const choice = weighted.length
      ? weighted[Math.floor(Math.random() * weighted.length)]
      : POWER_UP_TYPES.MAGNET;
    this.lastSpawnedType = choice;
    return choice;
  }

  /**
   * Returns active HUD entries with progress ratio (0..1) and expiring warning flag.
   */
  getActiveHUDList() {
    const active = [];
    if (this.shieldCharges > 0) {
      const def = POWER_UPS[POWER_UP_TYPES.SHIELD];
      active.push({
        id: def.id,
        label: def.shortLabel,
        color: def.color,
        glyph: def.hudGlyph,
        ratio: 1,
        remainingText: '1 HIT',
        expiring: false,
        isCharge: true
      });
    }

    for (const type of Object.keys(this.timers)) {
      const remaining = this.timers[type];
      if (remaining > 0) {
        const def = POWER_UPS[type];
        active.push({
          id: def.id,
          label: def.shortLabel,
          color: def.color,
          glyph: def.hudGlyph,
          ratio: Math.max(0, Math.min(1, remaining / def.duration)),
          remainingText: `${remaining.toFixed(1)}s`,
          expiring: remaining <= POWER_UP_SPAWN_RULES.warningThresholdSeconds,
          isCharge: false
        });
      }
    }
    return active;
  }
}
