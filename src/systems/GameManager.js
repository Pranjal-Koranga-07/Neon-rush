import { GAME_STATES, SPEED } from '../config/gameConfig.js';

/**
 * Central state coordinator for NEON RUSH.
 * Controls run state transitions, natural speed ramp, hitstop freeze frames,
 * screen shake triggers, and decoupled state callbacks to the UIManager.
 */
export class GameManager {
  constructor({ onStateChange } = {}) {
    this.state = GAME_STATES.MENU;
    this.onStateChange = onStateChange || (() => {});
    this.elapsedRunSeconds = 0;
    this.naturalSpeed = SPEED.base;
    this.hitstopTimer = 0;
    this.invulnTimer = 0;
  }

  getState() {
    return this.state;
  }

  setState(nextState, payload = null) {
    if (this.state === nextState && !payload) return;
    this.state = nextState;
    this.onStateChange(nextState, payload);
  }

  startRun() {
    this.elapsedRunSeconds = 0;
    this.naturalSpeed = SPEED.base;
    this.hitstopTimer = 0;
    this.invulnTimer = 0;
    this.setState(GAME_STATES.PLAYING);
  }

  pause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.setState(GAME_STATES.PAUSED);
    }
  }

  resume() {
    if (this.state === GAME_STATES.PAUSED) {
      this.setState(GAME_STATES.PLAYING);
    }
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) this.pause();
    else if (this.state === GAME_STATES.PAUSED) this.resume();
  }

  returnToMenu() {
    this.hitstopTimer = 0;
    this.invulnTimer = 0;
    this.setState(GAME_STATES.MENU);
  }

  triggerGameOver(summary) {
    this.setState(GAME_STATES.GAMEOVER, summary);
  }

  triggerHitstop(durationSec = 0.075) {
    this.hitstopTimer = Math.max(this.hitstopTimer, durationSec);
  }

  triggerInvulnerability(durationSec = 1.05) {
    this.invulnTimer = Math.max(this.invulnTimer, durationSec);
  }

  isInvulnerable() {
    return this.invulnTimer > 0;
  }

  /**
   * Advances run timers and returns whether gameplay simulation should step this frame.
   */
  stepTimers(dt) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return false;
    }
    if (this.state === GAME_STATES.PLAYING) {
      this.elapsedRunSeconds += dt;
      this.naturalSpeed = Math.min(SPEED.max, SPEED.base + this.elapsedRunSeconds * SPEED.rampPerSecond);
      return true;
    }
    return false;
  }

  getEffectiveSpeed(powerUpSpeedMultiplier = 1.0) {
    return this.naturalSpeed * powerUpSpeedMultiplier;
  }

  getNaturalSpeed() {
    return this.naturalSpeed;
  }
}
