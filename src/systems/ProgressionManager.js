import { SKINS, TRAILS } from '../config/skinsConfig.js';

const STORAGE_KEY = 'neon_rush_save_v1';

const DEFAULT_SAVE = {
  bestScore: 0,
  bestDistance: 0,
  coins: 0,
  totalRuns: 0,
  totalDistance: 0,
  unlockedSkins: [SKINS[0].id],
  unlockedTrails: [TRAILS[0].id],
  equippedSkin: SKINS[0].id,
  equippedTrail: TRAILS[0].id,
  settings: {
    sfxEnabled: true,
    musicEnabled: true,
    screenShake: true
  }
};

function cloneDefaults() {
  return {
    ...DEFAULT_SAVE,
    unlockedSkins: [...DEFAULT_SAVE.unlockedSkins],
    unlockedTrails: [...DEFAULT_SAVE.unlockedTrails],
    settings: { ...DEFAULT_SAVE.settings }
  };
}

/**
 * Handles persistent localStorage progress with graceful error handling
 * (private browsing, quota limits, disabled storage, or corrupted JSON).
 */
export class ProgressionManager {
  constructor() {
    this.storageAvailable = this._probeStorage();
    this.data = this._load();
  }

  _probeStorage() {
    try {
      const testKey = '__nr_probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  _load() {
    const base = cloneDefaults();
    if (!this.storageAvailable) return base;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;

      const validSkins = Array.isArray(parsed.unlockedSkins)
        ? parsed.unlockedSkins.filter((id) => SKINS.some((s) => s.id === id))
        : [];
      if (!validSkins.includes(SKINS[0].id)) validSkins.unshift(SKINS[0].id);

      const validTrails = Array.isArray(parsed.unlockedTrails)
        ? parsed.unlockedTrails.filter((id) => TRAILS.some((t) => t.id === id))
        : [];
      if (!validTrails.includes(TRAILS[0].id)) validTrails.unshift(TRAILS[0].id);

      const equippedSkin = validSkins.includes(parsed.equippedSkin)
        ? parsed.equippedSkin
        : SKINS[0].id;
      const equippedTrail = validTrails.includes(parsed.equippedTrail)
        ? parsed.equippedTrail
        : TRAILS[0].id;

      return {
        bestScore: Math.max(0, Number(parsed.bestScore) || 0),
        bestDistance: Math.max(0, Number(parsed.bestDistance) || 0),
        coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
        totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
        totalDistance: Math.max(0, Number(parsed.totalDistance) || 0),
        unlockedSkins: validSkins,
        unlockedTrails: validTrails,
        equippedSkin,
        equippedTrail,
        settings: {
          sfxEnabled: parsed.settings?.sfxEnabled !== false,
          musicEnabled: parsed.settings?.musicEnabled !== false,
          screenShake: parsed.settings?.screenShake !== false
        }
      };
    } catch {
      return base;
    }
  }

  _save() {
    if (!this.storageAvailable) return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  getBestScore() {
    return this.data.bestScore;
  }

  getCoins() {
    return this.data.coins;
  }

  getSettings() {
    return { ...this.data.settings };
  }

  getEquippedSkin() {
    return this.data.equippedSkin;
  }

  getEquippedTrail() {
    return this.data.equippedTrail;
  }

  getSnapshot() {
    return {
      bestScore: this.data.bestScore,
      bestDistance: this.data.bestDistance,
      coins: this.data.coins,
      totalRuns: this.data.totalRuns,
      totalDistance: Math.floor(this.data.totalDistance),
      unlockedSkins: [...this.data.unlockedSkins],
      unlockedTrails: [...this.data.unlockedTrails],
      equippedSkin: this.data.equippedSkin,
      equippedTrail: this.data.equippedTrail,
      settings: { ...this.data.settings }
    };
  }

  recordRun({ score, distance, coinsCollected }) {
    const isNewBest = score > this.data.bestScore;
    if (isNewBest) this.data.bestScore = Math.floor(score);
    if (distance > this.data.bestDistance) this.data.bestDistance = Math.floor(distance);
    this.data.coins += Math.max(0, Math.floor(coinsCollected));
    this.data.totalRuns += 1;
    this.data.totalDistance += Math.max(0, distance);
    this._save();
    return {
      isNewBest,
      bestScore: this.data.bestScore,
      totalCoins: this.data.coins
    };
  }

  isSkinUnlocked(id) {
    return this.data.unlockedSkins.includes(id);
  }

  isTrailUnlocked(id) {
    return this.data.unlockedTrails.includes(id);
  }

  purchaseOrEquipSkin(id) {
    const skin = SKINS.find((s) => s.id === id);
    if (!skin) return { ok: false, reason: 'invalid' };
    if (this.isSkinUnlocked(id)) {
      this.data.equippedSkin = id;
      this._save();
      return { ok: true, action: 'equipped', id };
    }
    if (this.data.coins < skin.cost) {
      return { ok: false, reason: 'insufficient_coins', needed: skin.cost - this.data.coins };
    }
    this.data.coins -= skin.cost;
    this.data.unlockedSkins.push(id);
    this.data.equippedSkin = id;
    this._save();
    return { ok: true, action: 'unlocked', id };
  }

  purchaseOrEquipTrail(id) {
    const trail = TRAILS.find((t) => t.id === id);
    if (!trail) return { ok: false, reason: 'invalid' };
    if (this.isTrailUnlocked(id)) {
      this.data.equippedTrail = id;
      this._save();
      return { ok: true, action: 'equipped', id };
    }
    if (this.data.coins < trail.cost) {
      return { ok: false, reason: 'insufficient_coins', needed: trail.cost - this.data.coins };
    }
    this.data.coins -= trail.cost;
    this.data.unlockedTrails.push(id);
    this.data.equippedTrail = id;
    this._save();
    return { ok: true, action: 'unlocked', id };
  }

  updateSetting(key, value) {
    if (!(key in this.data.settings)) return;
    this.data.settings[key] = Boolean(value);
    this._save();
  }

  resetAll() {
    this.data = cloneDefaults();
    this._save();
    return this.getSnapshot();
  }
}
