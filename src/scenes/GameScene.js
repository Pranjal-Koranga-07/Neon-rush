import Phaser from 'phaser';
import { GAME_STATES, PALETTE, WORLD } from '../config/gameConfig.js';
import { POWER_UPS, POWER_UP_TYPES } from '../config/powerUpsConfig.js';
import { ObstacleManager } from '../systems/ObstacleManager.js';
import { PlayerController } from '../systems/PlayerController.js';
import { PowerUpManager } from '../systems/PowerUpManager.js';
import { ScoreManager } from '../systems/ScoreManager.js';

/**
 * Main Phaser 3 scene for NEON RUSH.
 * Renders the 3-layer synthwave parallax city, scrolling neon highway deck
 * (with gap cutouts), power-up FX overlays, particles, and orchestrates all systems.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init() {
    const services = this.registry.get('services');
    this.gameManager = services.gameManager;
    this.progression = services.progression;
    this.audio = services.audio;
    this.ui = services.ui;

    this.powerUps = new PowerUpManager();
    this.score = new ScoreManager();
    this.powerUps.setOnExpire((type) => {
      if (type === POWER_UP_TYPES.OVERDRIVE) {
        this._spawnPopup(this.player.x, this.player.y - 68, 'OVERDRIVE END', '#ff9b54');
      }
    });

    this.bgScrollFar = 0;
    this.bgScrollMid = 0;
    this.bgScrollNear = 0;
    this.deckScroll = 0;
    this.timeSec = 0;
    this.hudSyncAccum = 0;
    this.skyDirty = true;
    this.activePopups = [];
    this.speedLines = [];
  }

  create() {
    this.viewportW = this.scale.width;
    this.viewportH = this.scale.height;
    this.groundY = Math.round(this.viewportH * WORLD.groundRatio);
    this.playerAnchorX = this._computePlayerX();

    // Background & Parallax graphic layers
    this.skyGraphics = this.add.graphics().setDepth(0);
    this.sunGraphics = this.add.graphics().setDepth(1);
    this.starsGraphics = this.add.graphics().setDepth(2);
    this.cityFarGraphics = this.add.graphics().setDepth(3);
    this.cityMidGraphics = this.add.graphics().setDepth(4);
    this.cityNearGraphics = this.add.graphics().setDepth(5);
    this.gridGraphics = this.add.graphics().setDepth(6);
    this.deckGraphics = this.add.graphics().setDepth(11);
    this.fxGraphics = this.add.graphics().setDepth(25);

    this._initProceduralBackdrop();
    this._initSpeedLines();

    // Gameplay systems
    this.obstacleManager = new ObstacleManager(this, this.powerUps);
    this.player = new PlayerController(
      this,
      this.progression.getEquippedSkin(),
      this.progression.getEquippedTrail()
    );
    this.player.reset(this.playerAnchorX, this.groundY);

    // Input wiring (keyboard + pointer/touch)
    this._bindInputs();

    // Handle responsive viewport resizes
    this.scale.on('resize', this._handleResize, this);

    // Wire scene actions to UIManager buttons
    this.ui.bindActions({
      onStart: () => this.startNewRun(),
      onRestart: () => this.startNewRun(),
      onPauseToggle: () => this.togglePause(),
      onResume: () => this.resumeGame(),
      onMenu: () => this.returnToMenu(),
      onSkinChanged: (skinId) => {
        this.player.setSkin(skinId);
      },
      onTrailChanged: (trailId) => {
        this.player.setTrail(trailId);
      }
    });

    this.ui.renderState(GAME_STATES.MENU);
  }

  _computePlayerX() {
    const ratio = this.viewportW < 700 ? WORLD.playerScreenXRatioMobile : WORLD.playerScreenXRatio;
    return Math.round(Math.max(82, Math.min(290, this.viewportW * ratio)));
  }

  _initProceduralBackdrop() {
    // Twinkling stars
    this.stars = [];
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        nx: Math.random(),
        ny: Math.random() * 0.56,
        size: 1 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.5
      });
    }

    // 3 repeating skyscraper silhouettes
    this.buildingsFar = this._createBuildingLoop(18, 90, 175, 110, 260);
    this.buildingsMid = this._createBuildingLoop(14, 72, 130, 80, 195);
    this.buildingsNear = this._createBuildingLoop(10, 95, 160, 42, 115);
  }

  _createBuildingLoop(count, minW, maxW, minH, maxH) {
    const list = [];
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const w = minW + Math.random() * (maxW - minW);
      const h = minH + Math.random() * (maxH - minH);
      const gap = 8 + Math.random() * 26;
      list.push({
        x: cursor,
        w,
        h,
        spire: Math.random() < 0.35 ? 18 + Math.random() * 34 : 0,
        windowsSeed: Math.floor(Math.random() * 1000),
        accent: i % 3 === 0 ? 0x00f5ff : i % 3 === 1 ? 0xff2df7 : 0x7b5cff
      });
      cursor += w + gap;
    }
    return { items: list, totalWidth: cursor };
  }

  _initSpeedLines() {
    this.speedLines = [];
    for (let i = 0; i < 20; i++) {
      this.speedLines.push({
        x: Math.random() * this.viewportW,
        y: Math.random() * this.groundY,
        len: 70 + Math.random() * 130,
        speed: 900 + Math.random() * 700,
        alpha: 0.2 + Math.random() * 0.45
      });
    }
  }

  _bindInputs() {
    // Keyboard controls
    this.input.keyboard.on('keydown', (event) => {
      if (event.repeat) return;
      const code = event.code;

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        event.preventDefault();
        this.audio.unlock();
        const state = this.gameManager.getState();
        if (state === GAME_STATES.PLAYING) {
          this.player.queueJumpPress();
        }
      } else if (code === 'KeyP' || code === 'Escape') {
        const state = this.gameManager.getState();
        if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED) {
          this.togglePause();
        }
      } else if (code === 'KeyR') {
        if (this.gameManager.getState() === GAME_STATES.GAMEOVER) {
          this.startNewRun();
        }
      }
    });

    this.input.keyboard.on('keyup', (event) => {
      const code = event.code;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        this.player.queueJumpRelease();
      }
    });

    // Pointer / Touch controls directly on the canvas (UI buttons capture their own clicks)
    this.input.on('pointerdown', (pointer) => {
      this.audio.unlock();
      if (pointer.button !== 0 && pointer.pointerType === 'mouse') return;
      if (this.gameManager.getState() === GAME_STATES.PLAYING) {
        this.player.queueJumpPress();
      }
    });

    this.input.on('pointerup', () => {
      this.player.queueJumpRelease();
    });

    // Auto-pause gracefully when switching browser tab (good for Poki/CrazyGames!)
    this._onVisibilityChange = () => {
      if (document.hidden && this.gameManager.getState() === GAME_STATES.PLAYING) {
        this.gameManager.pause();
        this.audio.setTempoMultiplier(0.75);
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _handleResize(gameSize) {
    this.viewportW = gameSize.width;
    this.viewportH = gameSize.height;
    this.groundY = Math.round(this.viewportH * WORLD.groundRatio);
    this.playerAnchorX = this._computePlayerX();
    this.player.x = this.playerAnchorX;
    this.skyDirty = true;
  }

  startNewRun() {
    this.audio.unlock();
    this.audio.playClick();
    this.audio.setTempoMultiplier(1.0);
    if (this.progression.getSettings().musicEnabled) {
      this.audio.startMusic();
    }

    this.powerUps.reset();
    this.score.reset();
    this.obstacleManager.reset(this.viewportW);
    this.player.setSkin(this.progression.getEquippedSkin());
    this.player.setTrail(this.progression.getEquippedTrail());
    this.player.reset(this.playerAnchorX, this.groundY);
    this._clearPopups();
    this.gameManager.startRun();
    this.hudSyncAccum = 1;
  }

  togglePause() {
    this.audio.playClick();
    this.gameManager.togglePause();
    const isPaused = this.gameManager.getState() === GAME_STATES.PAUSED;
    this.audio.setTempoMultiplier(isPaused ? 0.72 : this.powerUps.getSpeedMultiplier());
  }

  resumeGame() {
    this.audio.playClick();
    this.gameManager.resume();
    this.audio.setTempoMultiplier(this.powerUps.getSpeedMultiplier());
  }

  returnToMenu() {
    this.audio.playClick();
    this.audio.setTempoMultiplier(0.92);
    this.powerUps.reset();
    this.obstacleManager.reset(this.viewportW);
    this.player.reset(this.playerAnchorX, this.groundY);
    this._clearPopups();
    this.gameManager.returnToMenu();
  }

  _clearPopups() {
    for (const p of this.activePopups) {
      p.text.destroy();
    }
    this.activePopups = [];
  }

  _spawnPopup(x, y, label, color = '#00f5ff') {
    const text = this.add.text(x, y, label, {
      fontFamily: "'Bahnschrift', 'Segoe UI', system-ui, sans-serif",
      fontSize: '19px',
      fontStyle: 'bold',
      color,
      stroke: '#0b0820',
      strokeThickness: 4
    });
    text.setOrigin(0.5);
    text.setDepth(30);
    this.activePopups.push({ text, age: 0, maxAge: 0.85 });
  }

  _triggerScreenShake(intensity = 0.009, durationMs = 180) {
    if (this.progression.getSettings().screenShake) {
      this.cameras.main.shake(durationMs, intensity);
    }
  }

  update(_time, deltaMs) {
    // Clamp dt to prevent huge physics jumps on tab resume or low FPS spikes
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    this.timeSec += dt;

    if (this.skyDirty) {
      this._drawStaticSky();
      this.skyDirty = false;
    }

    const state = this.gameManager.getState();

    // Animate living background on Menu & GameOver too!
    if (state === GAME_STATES.MENU) {
      this._scrollEnvironment(dt, 240);
      this.player.updateIdleAnimation(dt, this.groundY, this.timeSec);
      this._renderBackdrop(false, false);
      this._renderDeck([]);
      return;
    }

    if (state === GAME_STATES.GAMEOVER) {
      this._scrollEnvironment(dt, 70);
      this._updatePopups(dt);
      this._renderBackdrop(false, false);
      this._renderDeck(this.obstacleManager.gaps);
      return;
    }

    if (state === GAME_STATES.PAUSED) {
      // Keep world crisp and frozen while paused
      this._renderBackdrop(
        this.powerUps.isActive(POWER_UP_TYPES.OVERDRIVE),
        this.powerUps.isActive(POWER_UP_TYPES.SLOW_MOTION)
      );
      this._renderDeck(this.obstacleManager.gaps);
      return;
    }

    // Active Gameplay step (respects brief hitstop freeze frames)
    const shouldStep = this.gameManager.stepTimers(dt);
    const overdriveActive = this.powerUps.isActive(POWER_UP_TYPES.OVERDRIVE);
    const slowMoActive = this.powerUps.isActive(POWER_UP_TYPES.SLOW_MOTION);
    const shieldActive = this.powerUps.hasShield();
    const doubleJumpActive = this.powerUps.isActive(POWER_UP_TYPES.DOUBLE_JUMP);

    if (shouldStep) {
      this.powerUps.update(dt);
      const speedMult = this.powerUps.getSpeedMultiplier();
      const effectiveSpeed = this.gameManager.getEffectiveSpeed(speedMult);
      this.audio.setTempoMultiplier(overdriveActive ? 1.18 : slowMoActive ? 0.72 : 1.0 + (this.gameManager.getNaturalSpeed() - 390) / 1600);

      // Update score & difficulty tier
      const tieredUp = this.score.update(dt, effectiveSpeed, overdriveActive);
      if (tieredUp) {
        this._spawnPopup(this.viewportW * 0.5, this.viewportH * 0.25, `TIER UP: ${this.score.tier.label}!`, this.score.tier.color);
        this.audio.playPowerUp();
      }

      // Advance world & obstacle patterns
      this._scrollEnvironment(dt, effectiveSpeed);
      this.obstacleManager.update(
        dt,
        effectiveSpeed,
        this.viewportW,
        this.groundY,
        this.score.tier.id,
        this.gameManager.getNaturalSpeed(),
        this.player.x,
        this.player.y - this.player.size * 0.5,
        this.timeSec
      );

      // Step player kinematics
      const playerHalfW = this.player.size * 0.5 - 8;
      const supportY = this.obstacleManager.getSupportSurfaceY(
        this.player.x,
        this.player.prevBottomY,
        playerHalfW,
        this.groundY
      );

      const events = this.player.update(dt, {
        groundY: this.groundY,
        supportY,
        worldSpeed: effectiveSpeed,
        doubleJumpActive,
        shieldActive,
        overdriveActive,
        slowMoActive,
        invulnActive: this.gameManager.isInvulnerable(),
        timeSec: this.timeSec
      });

      if (events.jumped) this.audio.playJump(false);
      if (events.doubleJumped) this.audio.playJump(true);
      if (events.landed) this.audio.playLand();

      // Check collisions
      const playerRect = this.player.getHitbox();
      const collisions = this.obstacleManager.checkCollisions(playerRect, this.groundY);

      for (const coin of collisions.collectedCoins) {
        this.score.addCoin(coin.isEnergy);
        this.audio.playCoin(coin.isEnergy);
        this.player.emitBurst(coin.x, coin.y, coin.isEnergy ? '#00f5ff' : '#ffe600', coin.isEnergy ? 11 : 6, 150);
        if (coin.isEnergy) {
          this._spawnPopup(coin.x, coin.y - 20, '+3 ENERGY', '#00f5ff');
        }
      }

      for (const pu of collisions.collectedPowerUps) {
        const def = this.powerUps.activate(pu.type);
        this.score.addPowerUpBonus();
        this.audio.playPowerUp();
        if (pu.type === POWER_UP_TYPES.DOUBLE_JUMP) {
          this.player.grantMidAirDoubleJump();
        }
        this.player.emitBurst(pu.x, pu.y, def.color, 18, 250);
        this._spawnPopup(this.player.x, this.player.y - 72, `${def.name}!`, def.color);
      }

      if (events.fellInGap) {
        // Abyss gap is lethal even with shield (clear fair rule)
        this._endRun();
      } else if (collisions.hitHazard && !this.gameManager.isInvulnerable()) {
        if (this.powerUps.consumeShield()) {
          // Shield absorbs collision!
          this.obstacleManager.clearHazardAt(collisions.hitHazard.index);
          this.gameManager.triggerHitstop(0.065);
          this.gameManager.triggerInvulnerability(1.1);
          this.audio.playShieldBreak();
          this._triggerScreenShake(0.011, 200);
          this.player.emitBurst(this.player.x, this.player.y - 22, '#00f5ff', 22, 310);
          this._spawnPopup(this.player.x, this.player.y - 68, 'SHIELD SAVED!', '#00f5ff');
        } else {
          this._endRun();
        }
      }
    }

    this._updatePopups(dt);
    this._renderBackdrop(overdriveActive, slowMoActive);
    this._renderDeck(this.obstacleManager.gaps);

    // Sync HUD cleanly at ~20Hz so DOM never drops FPS
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.05) {
      this.hudSyncAccum = 0;
      this.ui.updateHUD({
        score: this.score.getScore(),
        distance: this.score.getDistance(),
        coins: this.score.coinsCollected,
        multiplier: this.score.getTotalMultiplier(),
        tierLabel: this.score.tier.label,
        tierColor: this.score.tier.color,
        activePowerUps: this.powerUps.getActiveHUDList(),
        overdrive: overdriveActive,
        slowMo: slowMoActive
      });
    }
  }

  _endRun() {
    this.audio.playCollision();
    this.audio.setTempoMultiplier(0.75);
    this._triggerScreenShake(0.018, 320);
    this.player.emitDeathExplosion();

    const prevBest = this.progression.getBestScore();
    const summary = this.score.getRunSummary(prevBest);
    const saved = this.progression.recordRun({
      score: summary.score,
      distance: summary.distance,
      coinsCollected: summary.coins
    });

    this.gameManager.triggerGameOver({
      ...summary,
      bestScore: saved.bestScore,
      isNewBest: saved.isNewBest,
      bankCoins: saved.totalCoins
    });

    this.time.delayedCall(260, () => {
      this.audio.playGameOver();
    });
  }

  _scrollEnvironment(dt, speed) {
    this.bgScrollFar += speed * 0.08 * dt;
    this.bgScrollMid += speed * 0.22 * dt;
    this.bgScrollNear += speed * 0.42 * dt;
    this.deckScroll += speed * dt;

    for (const line of this.speedLines) {
      line.x -= line.speed * dt;
      if (line.x + line.len < 0) {
        line.x = this.viewportW + 40;
        line.y = Math.random() * this.groundY;
      }
    }
  }

  _updatePopups(dt) {
    for (let i = this.activePopups.length - 1; i >= 0; i--) {
      const p = this.activePopups[i];
      p.age += dt;
      p.text.y -= dt * 48;
      p.text.alpha = Math.max(0, 1 - p.age / p.maxAge);
      if (p.age >= p.maxAge) {
        p.text.destroy();
        this.activePopups.splice(i, 1);
      }
    }
  }

  _drawStaticSky() {
    const g = this.skyGraphics;
    g.clear();
    g.fillGradientStyle(0x070518, 0x070518, 0x261052, 0x261052, 1);
    g.fillRect(0, 0, this.viewportW, this.groundY + 40);
    // Deep abyss floor gradient below deck
    g.fillGradientStyle(0x13072b, 0x13072b, 0x04020d, 0x04020d, 1);
    g.fillRect(0, this.groundY, this.viewportW, this.viewportH - this.groundY + 40);
  }

  _renderBackdrop(overdriveActive, slowMoActive) {
    // 1. Synthwave Sun halo on horizon
    const sunG = this.sunGraphics;
    sunG.clear();
    const sunX = this.viewportW * 0.62;
    const sunY = this.groundY - Math.min(185, this.viewportH * 0.25);
    const sunR = Math.min(115, this.viewportW * 0.12);

    sunG.fillStyle(overdriveActive ? 0xff6b00 : 0xff2df7, 0.11);
    sunG.fillCircle(sunX, sunY, sunR * 1.65);
    sunG.fillStyle(overdriveActive ? 0xffe600 : 0xff2a6d, 0.18);
    sunG.fillCircle(sunX, sunY, sunR * 1.24);
    sunG.fillStyle(overdriveActive ? 0xffb300 : 0xff3f8e, 0.42);
    sunG.fillCircle(sunX, sunY, sunR);

    // Stylish retro horizon cut-stripes through sun
    sunG.fillStyle(0x1c0d42, 0.85);
    for (let s = 0; s < 5; s++) {
      const sy = sunY + sunR * (0.1 + s * 0.18);
      sunG.fillRect(sunX - sunR - 4, sy, sunR * 2 + 8, 3 + s * 2.2);
    }

    // 2. Twinkling stars
    const stG = this.starsGraphics;
    stG.clear();
    for (const st of this.stars) {
      const a = 0.28 + (Math.sin(this.timeSec * st.speed + st.phase) * 0.5 + 0.5) * 0.65;
      stG.fillStyle(0xdcfaff, a);
      stG.fillCircle(st.nx * this.viewportW, st.ny * this.viewportH, st.size);
    }

    // 3. Parallax skyline layers
    this._renderCityLayer(this.cityFarGraphics, this.buildingsFar, this.bgScrollFar, 0x120a33, 0.72, false);
    this._renderCityLayer(this.cityMidGraphics, this.buildingsMid, this.bgScrollMid, 0x180c42, 0.88, true);
    this._renderCityLayer(this.cityNearGraphics, this.buildingsNear, this.bgScrollNear, 0x0f0829, 0.96, true);

    // 4. Subtle perspective floor glow grid behind player
    const gridG = this.gridGraphics;
    gridG.clear();
    gridG.lineStyle(1, slowMoActive ? 0xc06cff : overdriveActive ? 0xff6b00 : 0x00f5ff, 0.15);
    const horizonLineY = this.groundY - 58;
    gridG.beginPath();
    gridG.moveTo(0, horizonLineY);
    gridG.lineTo(this.viewportW, horizonLineY);
    gridG.strokePath();

    // 5. Overdrive speed lines / Slow-Mo tint
    const fxG = this.fxGraphics;
    fxG.clear();
    if (overdriveActive) {
      for (const l of this.speedLines) {
        fxG.lineStyle(2, 0xffe600, l.alpha * 0.55);
        fxG.beginPath();
        fxG.moveTo(l.x, l.y);
        fxG.lineTo(l.x + l.len, l.y);
        fxG.strokePath();
      }
    } else if (slowMoActive) {
      fxG.fillStyle(0x9b4dff, 0.08);
      fxG.fillRect(0, 0, this.viewportW, this.viewportH);
    }
  }

  _renderCityLayer(g, loop, scroll, fillColor, alpha, drawWindows) {
    g.clear();
    const totalW = loop.totalWidth;
    const offset = ((scroll % totalW) + totalW) % totalW;
    const baseY = this.groundY + 8;

    for (let repeat = -1; repeat <= Math.ceil(this.viewportW / totalW) + 1; repeat++) {
      const originX = repeat * totalW - offset;
      for (const b of loop.items) {
        const bx = originX + b.x;
        if (bx + b.w < -10 || bx > this.viewportW + 10) continue;
        const by = baseY - b.h;
        g.fillStyle(fillColor, alpha);
        g.fillRect(bx, by, b.w, b.h);

        // Glowing roofline trim
        g.fillStyle(b.accent, drawWindows ? 0.34 : 0.18);
        g.fillRect(bx, by, b.w, 2.2);

        if (b.spire > 0) {
          g.fillStyle(fillColor, alpha);
          g.fillRect(bx + b.w * 0.5 - 2, by - b.spire, 4, b.spire);
          g.fillStyle(0xff2df7, 0.55);
          g.fillCircle(bx + b.w * 0.5, by - b.spire, 2.2);
        }

        if (drawWindows) {
          const cols = Math.max(2, Math.floor((b.w - 18) / 18));
          const rows = Math.max(2, Math.floor((b.h - 28) / 22));
          g.fillStyle(b.accent, 0.16);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              if (((b.windowsSeed + r * 7 + c * 13) % 5) < 2) {
                g.fillRect(bx + 10 + c * 18, by + 16 + r * 22, 8, 5);
              }
            }
          }
        }
      }
    }
  }

  _renderDeck(gaps) {
    const g = this.deckGraphics;
    g.clear();

    // Compute solid ground spans around gaps
    const sorted = [...gaps].sort((a, b) => a.startX - b.startX);
    const spans = [];
    let cursor = -40;
    for (const gap of sorted) {
      if (gap.startX > cursor) {
        spans.push({ start: cursor, end: gap.startX });
      }
      cursor = Math.max(cursor, gap.startX + gap.width);
    }
    if (cursor < this.viewportW + 40) {
      spans.push({ start: cursor, end: this.viewportW + 40 });
    }

    const deckHeight = Math.max(110, this.viewportH - this.groundY + 20);
    const stripeSpacing = 64;
    const stripeOffset = ((this.deckScroll % stripeSpacing) + stripeSpacing) % stripeSpacing;

    for (const span of spans) {
      const w = span.end - span.start;
      if (w <= 0) continue;

      // Deck base body
      g.fillStyle(0x110b2e, 1);
      g.fillRect(span.start, this.groundY, w, deckHeight);

      // Sub-surface horizontal accent bar
      g.fillStyle(0x1d124a, 0.9);
      g.fillRect(span.start, this.groundY + 18, w, 14);

      // Glowing neon top highway rail
      g.fillStyle(0x00f5ff, 0.25);
      g.fillRect(span.start, this.groundY - 5, w, 12);
      g.fillStyle(0x00f5ff, 1);
      g.fillRect(span.start, this.groundY - 1, w, 4);

      // Scrolling energy chevron stripes
      g.lineStyle(2, 0x00f5ff, 0.24);
      const firstStripe = Math.floor((span.start + stripeOffset) / stripeSpacing) * stripeSpacing - stripeOffset;
      for (let sx = firstStripe; sx < span.end + stripeSpacing; sx += stripeSpacing) {
        if (sx < span.start || sx > span.end - 10) continue;
        g.beginPath();
        g.moveTo(sx + 10, this.groundY + 14);
        g.lineTo(sx, this.groundY + 28);
        g.lineTo(sx - 18, this.groundY + deckHeight);
        g.strokePath();
      }
    }
  }

  shutdown() {
    this.scale.off('resize', this._handleResize, this);
    if (this._onVisibilityChange) {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    this.player?.destroy();
  }
}
