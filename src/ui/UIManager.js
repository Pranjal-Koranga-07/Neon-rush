import { GAME_STATES } from '../config/gameConfig.js';
import { SKINS, TRAILS } from '../config/skinsConfig.js';

/**
 * Generates lightweight inline SVG previews matching each procedural character skin
 * so the Character Selection screen looks crisp and authentic at any resolution.
 */
function buildSkinPreviewSVG(skin) {
  let shape = '';
  if (skin.shape === 'diamond_hex') {
    shape = '<polygon points="32,8 52,20 54,44 32,56 10,44 12,20" ';
  } else if (skin.shape === 'prism') {
    shape = '<polygon points="34,7 56,34 44,54 14,52 10,22" ';
  } else if (skin.shape === 'octagon') {
    shape = '<polygon points="22,9 42,9 55,22 55,42 42,55 22,55 9,42 9,22" ';
  } else if (skin.shape === 'shard') {
    shape = '<polygon points="56,30 34,9 10,18 14,48 36,55" ';
  } else if (skin.shape === 'star_core') {
    shape = '<polygon points="32,6 40,21 57,24 44,36 47,53 32,45 17,53 20,36 7,24 24,21" ';
  } else {
    shape = '<polygon points="18,9 46,9 55,18 55,46 46,55 18,55 9,46 9,18" ';
  }

  return `
    <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
      <defs>
        <linearGradient id="sg_${skin.id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${skin.primary}"/>
          <stop offset="100%" stop-color="${skin.secondary}"/>
        </linearGradient>
      </defs>
      ${shape} fill="url(#sg_${skin.id})" stroke="#fff" stroke-width="2.6" />
      <rect x="20" y="21" width="24" height="22" rx="6" fill="${skin.core}" />
      <rect x="30" y="27" width="16" height="8" rx="4" fill="${skin.eye}" />
      <rect x="22" y="36" width="8" height="3" fill="${skin.secondary}" />
    </svg>
  `;
}

/**
 * Decoupled DOM UI manager layered over the Phaser canvas.
 * Handles Main Menu, Gameplay HUD, Pause, Game Over, Character Selection, and Settings.
 */
export class UIManager {
  constructor(rootEl, progression, audio) {
    this.root = rootEl;
    this.progression = progression;
    this.audio = audio;
    this.actions = {};
    this.activeModal = null; // 'customize' | 'settings' | null
    this.customizeTab = 'skins'; // 'skins' | 'trails'
    this.confirmReset = false;
    this.currentState = GAME_STATES.MENU;
    this.lastGameOverSummary = null;
    this.toastTimer = null;

    this._buildShell();
  }

  bindActions(actions) {
    this.actions = { ...this.actions, ...actions };
  }

  _buildShell() {
    this.root.innerHTML = `
      <div class="hud hidden" id="nr-hud">
        <div class="hud-left">
          <div class="hud-card score-card">
            <span class="hud-label">SCORE</span>
            <span class="hud-value" id="hud-score">0</span>
          </div>
          <div class="hud-card mini-card">
            <span class="hud-label">DIST</span>
            <span class="hud-sub" id="hud-dist">0m</span>
          </div>
          <div class="hud-card mini-card coin-card">
            <span class="coin-dot">◆</span>
            <span class="hud-sub" id="hud-coins">0</span>
          </div>
        </div>
        <div class="hud-center">
          <div class="tier-badge" id="hud-tier">EASY</div>
          <div class="mult-badge" id="hud-mult">×1.0</div>
        </div>
        <div class="hud-right">
          <button class="icon-btn" id="btn-hud-mute" title="Toggle Sound" aria-label="Toggle Sound">🔊</button>
          <button class="icon-btn" id="btn-hud-pause" title="Pause (P / Esc)" aria-label="Pause Game">⏸</button>
        </div>
        <div class="powerup-strip" id="hud-powerups"></div>
      </div>

      <div class="overlay" id="nr-overlay"></div>
      <div class="toast hidden" id="nr-toast"></div>
    `;

    this.hudEl = this.root.querySelector('#nr-hud');
    this.overlayEl = this.root.querySelector('#nr-overlay');
    this.toastEl = this.root.querySelector('#nr-toast');

    this.hudScore = this.root.querySelector('#hud-score');
    this.hudDist = this.root.querySelector('#hud-dist');
    this.hudCoins = this.root.querySelector('#hud-coins');
    this.hudTier = this.root.querySelector('#hud-tier');
    this.hudMult = this.root.querySelector('#hud-mult');
    this.hudPowerUps = this.root.querySelector('#hud-powerups');
    this.btnMute = this.root.querySelector('#btn-hud-mute');
    this.btnPause = this.root.querySelector('#btn-hud-pause');

    this._syncMuteIcon();

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = this.progression.getSettings();
      const next = !(s.sfxEnabled || s.musicEnabled);
      this.progression.updateSetting('sfxEnabled', next);
      this.progression.updateSetting('musicEnabled', next);
      this.audio.setSfxEnabled(next);
      this.audio.setMusicEnabled(next);
      this._syncMuteIcon();
      if (next) this.audio.playClick();
    });

    this.btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      this.actions.onPauseToggle?.();
    });
  }

  _syncMuteIcon() {
    const s = this.progression.getSettings();
    const anyOn = s.sfxEnabled || s.musicEnabled;
    this.btnMute.textContent = anyOn ? '🔊' : '🔇';
    this.btnMute.classList.toggle('is-muted', !anyOn);
  }

  showToast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 1800);
  }

  renderState(state, payload = null) {
    this.currentState = state;
    if (state === GAME_STATES.GAMEOVER && payload) {
      this.lastGameOverSummary = payload;
    }
    if (state === GAME_STATES.PLAYING) {
      this.activeModal = null;
      this.hudEl.classList.remove('hidden');
      this.overlayEl.innerHTML = '';
      this.overlayEl.classList.add('hidden');
      return;
    }

    this.hudEl.classList.toggle('hidden', state === GAME_STATES.MENU);
    this.overlayEl.classList.remove('hidden');
    this._syncMuteIcon();

    if (this.activeModal === 'customize') {
      this._renderCustomizeModal();
      return;
    }
    if (this.activeModal === 'settings') {
      this._renderSettingsModal();
      return;
    }

    if (state === GAME_STATES.MENU) {
      this._renderMainMenu();
    } else if (state === GAME_STATES.PAUSED) {
      this._renderPauseScreen();
    } else if (state === GAME_STATES.GAMEOVER) {
      this._renderGameOver(this.lastGameOverSummary || {});
    }
  }

  _renderMainMenu() {
    const snap = this.progression.getSnapshot();
    this.overlayEl.innerHTML = `
      <div class="menu-container">
        <div class="top-stats-bar">
          <div class="stat-pill"><span class="label">BEST</span> <strong>${snap.bestScore.toLocaleString()}</strong></div>
          <div class="stat-pill coin-pill"><span class="coin-dot">◆</span> <strong>${snap.coins.toLocaleString()}</strong></div>
        </div>

        <div class="hero-block">
          <div class="eyebrow">CYBER-ARCADE ENDLESS RUNNER</div>
          <h1 class="game-title">NEON<span>RUSH</span></h1>
          <p class="hero-sub">Precision jumps. Fair patterns. Five power-ups.</p>
        </div>

        <div class="menu-actions">
          <button class="btn btn-primary btn-play" id="btn-play">▶ PLAY</button>
          <div class="menu-sub-actions">
            <button class="btn btn-secondary" id="btn-customize">◈ SKINS & TRAILS</button>
            <button class="btn btn-secondary" id="btn-settings">⚙ SETTINGS</button>
          </div>
        </div>

        <div class="controls-hint">
          <span><kbd>SPACE</kbd> / <kbd>TAP</kbd> Jump (Hold for height)</span>
          <span><kbd>P</kbd> Pause</span>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#btn-play').addEventListener('click', () => {
      this.actions.onStart?.();
    });
    this.overlayEl.querySelector('#btn-customize').addEventListener('click', () => {
      this.audio.playClick();
      this.activeModal = 'customize';
      this.renderState(this.currentState);
    });
    this.overlayEl.querySelector('#btn-settings').addEventListener('click', () => {
      this.audio.playClick();
      this.confirmReset = false;
      this.activeModal = 'settings';
      this.renderState(this.currentState);
    });
  }

  _renderPauseScreen() {
    const s = this.progression.getSettings();
    this.overlayEl.innerHTML = `
      <div class="panel-card">
        <h2 class="panel-title">PAUSED</h2>
        <div class="quick-toggles">
          <button class="toggle-chip ${s.sfxEnabled ? 'on' : ''}" id="pause-sfx">SFX: ${s.sfxEnabled ? 'ON' : 'OFF'}</button>
          <button class="toggle-chip ${s.musicEnabled ? 'on' : ''}" id="pause-music">MUSIC: ${s.musicEnabled ? 'ON' : 'OFF'}</button>
        </div>
        <div class="panel-actions">
          <button class="btn btn-primary" id="btn-resume">▶ RESUME</button>
          <button class="btn btn-secondary" id="btn-pause-restart">↻ RESTART</button>
          <button class="btn btn-ghost" id="btn-pause-menu">MAIN MENU</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#btn-resume').addEventListener('click', () => this.actions.onResume?.());
    this.overlayEl.querySelector('#btn-pause-restart').addEventListener('click', () => this.actions.onRestart?.());
    this.overlayEl.querySelector('#btn-pause-menu').addEventListener('click', () => this.actions.onMenu?.());
    this.overlayEl.querySelector('#pause-sfx').addEventListener('click', () => {
      const next = !this.progression.getSettings().sfxEnabled;
      this.progression.updateSetting('sfxEnabled', next);
      this.audio.setSfxEnabled(next);
      this.renderState(GAME_STATES.PAUSED);
    });
    this.overlayEl.querySelector('#pause-music').addEventListener('click', () => {
      const next = !this.progression.getSettings().musicEnabled;
      this.progression.updateSetting('musicEnabled', next);
      this.audio.setMusicEnabled(next);
      this.renderState(GAME_STATES.PAUSED);
    });
  }

  _renderGameOver(summary) {
    const isNew = Boolean(summary.isNewBest);
    this.overlayEl.innerHTML = `
      <div class="panel-card gameover-card">
        ${isNew ? '<div class="new-best-badge">★ NEW PERSONAL BEST!</div>' : '<div class="eyebrow small">RUN COMPLETE</div>'}
        <h2 class="panel-title danger">GAME OVER</h2>

        <div class="stats-grid">
          <div class="stat-box highlight">
            <span class="stat-k">FINAL SCORE</span>
            <span class="stat-v">${(summary.score || 0).toLocaleString()}</span>
          </div>
          <div class="stat-box">
            <span class="stat-k">BEST SCORE</span>
            <span class="stat-v cyan">${(summary.bestScore || 0).toLocaleString()}</span>
          </div>
          <div class="stat-box">
            <span class="stat-k">DISTANCE</span>
            <span class="stat-v">${summary.distance || 0}m</span>
          </div>
          <div class="stat-box">
            <span class="stat-k">COINS</span>
            <span class="stat-v yellow">+${summary.coins || 0}</span>
          </div>
        </div>

        <div class="panel-actions">
          <button class="btn btn-primary" id="btn-retry">↻ PLAY AGAIN</button>
          <div class="menu-sub-actions">
            <button class="btn btn-secondary" id="btn-go-skins">◈ SKINS</button>
            <button class="btn btn-ghost" id="btn-go-menu">MENU</button>
          </div>
        </div>
        <div class="controls-hint compact">Press <kbd>R</kbd> to restart instantly</div>
      </div>
    `;

    this.overlayEl.querySelector('#btn-retry').addEventListener('click', () => this.actions.onRestart?.());
    this.overlayEl.querySelector('#btn-go-skins').addEventListener('click', () => {
      this.audio.playClick();
      this.activeModal = 'customize';
      this.renderState(this.currentState);
    });
    this.overlayEl.querySelector('#btn-go-menu').addEventListener('click', () => this.actions.onMenu?.());
  }

  _renderCustomizeModal() {
    const snap = this.progression.getSnapshot();
    const isSkins = this.customizeTab === 'skins';

    const itemsHTML = isSkins
      ? SKINS.map((skin) => {
          const unlocked = snap.unlockedSkins.includes(skin.id);
          const equipped = snap.equippedSkin === skin.id;
          const canAfford = snap.coins >= skin.cost;
          return `
            <div class="shop-card ${equipped ? 'equipped' : ''}">
              <div class="shop-preview">${buildSkinPreviewSVG(skin)}</div>
              <div class="shop-name">${skin.name}</div>
              <div class="shop-desc">${skin.tagline}</div>
              <button
                class="btn btn-sm ${equipped ? 'btn-equipped' : unlocked ? 'btn-secondary' : canAfford ? 'btn-primary' : 'btn-locked'}"
                data-skin-id="${skin.id}"
              >
                ${equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `◆ ${skin.cost}`}
              </button>
            </div>
          `;
        }).join('')
      : TRAILS.map((trail) => {
          const unlocked = snap.unlockedTrails.includes(trail.id);
          const equipped = snap.equippedTrail === trail.id;
          const canAfford = snap.coins >= trail.cost;
          const grad = `linear-gradient(90deg, ${trail.colors.join(', ')})`;
          return `
            <div class="shop-card ${equipped ? 'equipped' : ''}">
              <div class="trail-swatch" style="background:${grad}; box-shadow: 0 0 18px ${trail.colors[0]}66"></div>
              <div class="shop-name">${trail.name}</div>
              <div class="shop-desc">${trail.tagline}</div>
              <button
                class="btn btn-sm ${equipped ? 'btn-equipped' : unlocked ? 'btn-secondary' : canAfford ? 'btn-primary' : 'btn-locked'}"
                data-trail-id="${trail.id}"
              >
                ${equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `◆ ${trail.cost}`}
              </button>
            </div>
          `;
        }).join('');

    this.overlayEl.innerHTML = `
      <div class="panel-card wide-card">
        <div class="modal-header">
          <div>
            <h2 class="panel-title left">CUSTOMIZE</h2>
            <div class="modal-sub">Total Runs: ${snap.totalRuns} · Lifetime: ${snap.totalDistance.toLocaleString()}m</div>
          </div>
          <div class="stat-pill coin-pill"><span class="coin-dot">◆</span> <strong>${snap.coins.toLocaleString()}</strong></div>
        </div>

        <div class="tab-bar">
          <button class="tab-btn ${isSkins ? 'active' : ''}" id="tab-skins">SKINS (${snap.unlockedSkins.length}/${SKINS.length})</button>
          <button class="tab-btn ${!isSkins ? 'active' : ''}" id="tab-trails">TRAILS (${snap.unlockedTrails.length}/${TRAILS.length})</button>
        </div>

        <div class="shop-grid">${itemsHTML}</div>

        <div class="modal-footer">
          <button class="btn btn-secondary" id="btn-close-modal">← BACK</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#tab-skins').addEventListener('click', () => {
      this.audio.playClick();
      this.customizeTab = 'skins';
      this._renderCustomizeModal();
    });
    this.overlayEl.querySelector('#tab-trails').addEventListener('click', () => {
      this.audio.playClick();
      this.customizeTab = 'trails';
      this._renderCustomizeModal();
    });
    this.overlayEl.querySelector('#btn-close-modal').addEventListener('click', () => {
      this.audio.playClick();
      this.activeModal = null;
      this.renderState(this.currentState);
    });

    this.overlayEl.querySelectorAll('[data-skin-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-skin-id');
        const res = this.progression.purchaseOrEquipSkin(id);
        if (res.ok) {
          this.actions.onSkinChanged?.(id);
          if (res.action === 'unlocked') {
            this.audio.playUnlock();
            this.showToast('Skin Unlocked & Equipped!');
          } else {
            this.audio.playClick();
          }
          this._renderCustomizeModal();
        } else {
          this.showToast(`Need ${res.needed} more coins`);
        }
      });
    });

    this.overlayEl.querySelectorAll('[data-trail-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-trail-id');
        const res = this.progression.purchaseOrEquipTrail(id);
        if (res.ok) {
          this.actions.onTrailChanged?.(id);
          if (res.action === 'unlocked') {
            this.audio.playUnlock();
            this.showToast('Trail Unlocked & Equipped!');
          } else {
            this.audio.playClick();
          }
          this._renderCustomizeModal();
        } else {
          this.showToast(`Need ${res.needed} more coins`);
        }
      });
    });
  }

  _renderSettingsModal() {
    const s = this.progression.getSettings();
    this.overlayEl.innerHTML = `
      <div class="panel-card">
        <h2 class="panel-title">SETTINGS</h2>
        <div class="settings-list">
          <div class="setting-row">
            <div>
              <div class="setting-name">Sound Effects</div>
              <div class="setting-desc">Jump, coin, power-up & collision SFX</div>
            </div>
            <button class="switch ${s.sfxEnabled ? 'on' : ''}" id="set-sfx">${s.sfxEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-name">Background Music</div>
              <div class="setting-desc">Procedural synthwave arcade loop</div>
            </div>
            <button class="switch ${s.musicEnabled ? 'on' : ''}" id="set-music">${s.musicEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-name">Screen Shake</div>
              <div class="setting-desc">Impact shake on shield shatter & crash</div>
            </div>
            <button class="switch ${s.screenShake ? 'on' : ''}" id="set-shake">${s.screenShake ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="controls-box">
          <div><kbd>SPACE</kbd> / <kbd>↑</kbd> / <kbd>TAP</kbd> — Jump (hold longer for higher jump)</div>
          <div><kbd>P</kbd> / <kbd>ESC</kbd> — Pause · <kbd>R</kbd> — Restart</div>
        </div>

        <div class="modal-footer spread">
          <button class="btn btn-danger-outline btn-sm" id="btn-reset-save">
            ${this.confirmReset ? 'CONFIRM RESET?' : 'RESET PROGRESS'}
          </button>
          <button class="btn btn-secondary" id="btn-close-settings">← BACK</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#set-sfx').addEventListener('click', () => {
      const next = !this.progression.getSettings().sfxEnabled;
      this.progression.updateSetting('sfxEnabled', next);
      this.audio.setSfxEnabled(next);
      if (next) this.audio.playClick();
      this._renderSettingsModal();
    });
    this.overlayEl.querySelector('#set-music').addEventListener('click', () => {
      const next = !this.progression.getSettings().musicEnabled;
      this.progression.updateSetting('musicEnabled', next);
      this.audio.setMusicEnabled(next);
      this.audio.playClick();
      this._renderSettingsModal();
    });
    this.overlayEl.querySelector('#set-shake').addEventListener('click', () => {
      const next = !this.progression.getSettings().screenShake;
      this.progression.updateSetting('screenShake', next);
      this.audio.playClick();
      this._renderSettingsModal();
    });
    this.overlayEl.querySelector('#btn-reset-save').addEventListener('click', () => {
      if (!this.confirmReset) {
        this.confirmReset = true;
        this._renderSettingsModal();
        return;
      }
      this.progression.resetAll();
      this.actions.onSkinChanged?.(this.progression.getEquippedSkin());
      this.actions.onTrailChanged?.(this.progression.getEquippedTrail());
      this.confirmReset = false;
      this.audio.playClick();
      this.showToast('Progress reset');
      this._renderSettingsModal();
    });
    this.overlayEl.querySelector('#btn-close-settings').addEventListener('click', () => {
      this.audio.playClick();
      this.activeModal = null;
      this.renderState(this.currentState);
    });
  }

  updateHUD({ score, distance, coins, multiplier, tierLabel, tierColor, activePowerUps }) {
    this.hudScore.textContent = score.toLocaleString();
    this.hudDist.textContent = `${distance}m`;
    this.hudCoins.textContent = `${coins}`;
    this.hudTier.textContent = tierLabel;
    this.hudTier.style.color = tierColor;
    this.hudTier.style.borderColor = `${tierColor}77`;

    this.hudMult.textContent = `×${multiplier.toFixed(1)}`;
    this.hudMult.classList.toggle('overdrive', multiplier >= 2.0);

    // Render active power-up pills with draining bars
    if (!activePowerUps.length) {
      this.hudPowerUps.innerHTML = '';
      return;
    }

    this.hudPowerUps.innerHTML = activePowerUps
      .map(
        (pu) => `
        <div class="pu-pill ${pu.expiring ? 'expiring' : ''}" style="--pu-color: ${pu.color}">
          <span class="pu-glyph">${pu.glyph}</span>
          <div class="pu-meta">
            <div class="pu-row">
              <span class="pu-name">${pu.label}</span>
              <span class="pu-time">${pu.remainingText}</span>
            </div>
            <div class="pu-bar"><div class="pu-fill" style="width:${Math.round(pu.ratio * 100)}%"></div></div>
          </div>
        </div>
      `
      )
      .join('');
  }
}
