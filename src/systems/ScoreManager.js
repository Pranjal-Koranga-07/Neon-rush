import { DIFFICULTY_TIERS, SCORE, WORLD } from '../config/gameConfig.js';

/**
 * Tracks distance, coins, multipliers, tier progression, and final run summary.
 */
export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.distanceMeters = 0;
    this.distanceScore = 0;
    this.bonusScore = 0;
    this.coinsCollected = 0;
    this.energyOrbsCollected = 0;
    this.baseMultiplier = 1.0;
    this.overdriveMultiplier = 1.0;
    this.tier = DIFFICULTY_TIERS[0];
  }

  getTotalMultiplier() {
    return this.baseMultiplier * this.overdriveMultiplier;
  }

  getScore() {
    return Math.floor(this.distanceScore + this.bonusScore);
  }

  getDistance() {
    return Math.floor(this.distanceMeters);
  }

  /**
   * Advances distance and distance-based score for one frame.
   * Returns true if the player advanced into a higher difficulty tier.
   */
  update(dt, worldSpeedPx, overdriveActive) {
    const metersDelta = worldSpeedPx * dt * WORLD.metersPerPixel;
    this.distanceMeters += metersDelta;

    const prevTierId = this.tier.id;
    let nextTier = DIFFICULTY_TIERS[0];
    for (const candidate of DIFFICULTY_TIERS) {
      if (this.distanceMeters >= candidate.minDistance) {
        nextTier = candidate;
      }
    }
    this.tier = nextTier;
    this.baseMultiplier = nextTier.baseMultiplier;
    this.overdriveMultiplier = overdriveActive ? SCORE.overdriveBonusMultiplier : 1.0;

    this.distanceScore += metersDelta * SCORE.distancePointsPerMeter * this.getTotalMultiplier();
    return nextTier.id !== prevTierId;
  }

  addCoin(isEnergy = false) {
    if (isEnergy) {
      this.energyOrbsCollected += 1;
      this.coinsCollected += 3;
      this.bonusScore += SCORE.energyOrbPoints * this.getTotalMultiplier();
    } else {
      this.coinsCollected += 1;
      this.bonusScore += SCORE.coinPoints * this.getTotalMultiplier();
    }
  }

  addPowerUpBonus() {
    this.bonusScore += 40 * this.getTotalMultiplier();
  }

  getRunSummary(bestScore) {
    const finalScore = this.getScore();
    return {
      score: finalScore,
      distance: this.getDistance(),
      coins: this.coinsCollected,
      energyOrbs: this.energyOrbsCollected,
      tier: this.tier.label,
      bestScore: Math.max(bestScore, finalScore)
    };
  }
}
