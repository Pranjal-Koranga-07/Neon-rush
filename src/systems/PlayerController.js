import Phaser from 'phaser';
import { PLAYER_PHYSICS, WORLD } from '../config/gameConfig.js';
import { getSkinById, getTrailById } from '../config/skinsConfig.js';
import { getPlayerHitbox, stepVerticalVelocity } from './PhysicsSystem.js';

/**
 * Controls the player's geometric cyber-runner:
 * - Responsive jump physics (variable jump height, coyote time, jump buffer)
 * - Double jump strictly gated by the Double Jump power-up
 * - Squash/stretch, forward sprint lean, airborne tilt, and glow aura
 * - 5 distinct unlockable trail styles (ribbon, sparks, ghost, zigzag, rainbow)
 */
export class PlayerController {
  constructor(scene, skinId, trailId) {
    this.scene = scene;
    this.size = WORLD.playerSize;
    this.skin = getSkinById(skinId);
    this.trail = getTrailById(trailId);

    this.x = 240;
    this.y = 500; // bottom Y coordinate (feet position)
    this.vy = 0;
    this.isGrounded = true;
    this.coyoteTimer = PLAYER_PHYSICS.coyoteTime;
    this.jumpBufferTimer = 0;
    this.airJumpAvailable = false;
    this.jumpHeld = false;
    this.wasJumpReleased = false;
    this.prevBottomY = 500;

    this.scaleX = 1;
    this.scaleY = 1;
    this.runBobPhase = 0;
    this.trailPoints = [];
    this.trailEmitAccum = 0;
    this.ghostEmitAccum = 0;
    this.ghostPool = [];

    // Main visual container anchored at player's feet (x, y)
    this.container = scene.add.container(this.x, this.y - this.size * 0.5);
    this.container.setDepth(20);

    // Subtle ground halo / power-up aura beneath player
    this.aura = scene.add.image(0, 0, 'particle_glow');
    this.aura.setScale(2.8);
    this.aura.setAlpha(0.28);
    this.aura.setTint(Phaser.Display.Color.HexStringToColor(this.skin.glow).color);
    this.container.add(this.aura);

    // Core character sprite (replaceable via AssetManager key)
    this.sprite = scene.add.image(0, 0, `player_${this.skin.id}`);
    this.sprite.setDisplaySize(this.size + 14, this.size + 14);
    this.baseSpriteScaleX = this.sprite.scaleX;
    this.baseSpriteScaleY = this.sprite.scaleY;
    this.container.add(this.sprite);

    // Energy Shield ring overlay
    this.shieldSprite = scene.add.image(0, 0, 'fx_shield_ring');
    this.shieldSprite.setDisplaySize(this.size + 36, this.size + 36);
    this.shieldSprite.setVisible(false);
    this.container.add(this.shieldSprite);

    // Graphics layer for ribbon / zigzag / rainbow trails
    this.trailGraphics = scene.add.graphics();
    this.trailGraphics.setDepth(15);

    // Particle burst emitters
    this.burstEmitter = scene.add.particles(0, 0, 'particle_diamond', {
      speed: { min: 90, max: 290 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 220, max: 460 },
      emitting: false
    });
    this.burstEmitter.setDepth(24);
  }

  setSkin(skinId) {
    this.skin = getSkinById(skinId);
    this.sprite.setTexture(`player_${this.skin.id}`);
    this.sprite.setDisplaySize(this.size + 14, this.size + 14);
    this.baseSpriteScaleX = this.sprite.scaleX;
    this.baseSpriteScaleY = this.sprite.scaleY;
    this.aura.setTint(Phaser.Display.Color.HexStringToColor(this.skin.glow).color);
  }

  setTrail(trailId) {
    this.trail = getTrailById(trailId);
    this.trailPoints = [];
    this.trailGraphics.clear();
  }

  reset(x, groundY) {
    this.x = x;
    this.y = groundY;
    this.prevBottomY = groundY;
    this.vy = 0;
    this.isGrounded = true;
    this.coyoteTimer = PLAYER_PHYSICS.coyoteTime;
    this.jumpBufferTimer = 0;
    this.airJumpAvailable = false;
    this.jumpHeld = false;
    this.wasJumpReleased = false;
    this.scaleX = 1;
    this.scaleY = 1;
    this.runBobPhase = 0;
    this.trailPoints = [];
    this.trailGraphics.clear();
    this.container.setVisible(true);
    this.container.setAlpha(1);
    this.container.setPosition(this.x, this.y - this.size * 0.5);
    this.sprite.setRotation(0);
    this.sprite.setScale(this.baseSpriteScaleX, this.baseSpriteScaleY);
    this.shieldSprite.setVisible(false);
    this._clearGhosts();
  }

  _clearGhosts() {
    for (const g of this.ghostPool) {
      g.destroy();
    }
    this.ghostPool = [];
  }

  queueJumpPress() {
    this.jumpHeld = true;
    this.jumpBufferTimer = PLAYER_PHYSICS.jumpBufferTime;
  }

  queueJumpRelease() {
    if (this.jumpHeld) {
      this.wasJumpReleased = true;
    }
    this.jumpHeld = false;
  }

  /**
   * Advances physics, animation, and trail rendering.
   * Returns an event object { jumped, doubleJumped, landed, fellInGap }.
   */
  update(dt, { groundY, supportY, worldSpeed, doubleJumpActive, shieldActive, overdriveActive, slowMoActive, invulnActive, timeSec }) {
    const events = {
      jumped: false,
      doubleJumped: false,
      landed: false,
      fellInGap: false
    };

    this.prevBottomY = this.y;

    // Update timers
    if (this.isGrounded) {
      this.coyoteTimer = PLAYER_PHYSICS.coyoteTime;
      this.airJumpAvailable = doubleJumpActive;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      if (!doubleJumpActive) {
        this.airJumpAvailable = false;
      } else if (this.airJumpAvailable === false && this._justGotDoubleJump) {
        this.airJumpAvailable = true;
      }
    }
    this._justGotDoubleJump = false;

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Attempt jump from ground/coyote or double-jump while airborne
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.vy = PLAYER_PHYSICS.jumpVelocity;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.airJumpAvailable = doubleJumpActive;
        // Squash-and-stretch launch
        this.scaleX = 0.78;
        this.scaleY = 1.28;
        events.jumped = true;
        this.emitBurst(this.x, this.y - 4, this.skin.primary, 9, 130);
      } else if (doubleJumpActive && this.airJumpAvailable) {
        this.vy = PLAYER_PHYSICS.doubleJumpVelocity;
        this.airJumpAvailable = false;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.80;
        this.scaleY = 1.26;
        events.doubleJumped = true;
        this.emitBurst(this.x, this.y - 6, '#4dff88', 14, 210);
      }
    }

    // Integrate vertical physics
    const wasGrounded = this.isGrounded;
    this.vy = stepVerticalVelocity(this.vy, dt, this.jumpHeld, this.wasJumpReleased);
    this.wasJumpReleased = false;
    this.y += this.vy * dt;

    // Resolve support surface (either deck ground or rideable tall block top)
    if (supportY !== null && this.vy >= 0 && this.prevBottomY <= supportY + 14 && this.y >= supportY) {
      this.y = supportY;
      const hardImpact = this.vy > 480;
      this.vy = 0;
      this.isGrounded = true;
      this.airJumpAvailable = doubleJumpActive;
      if (!wasGrounded) {
        events.landed = true;
        this.scaleX = hardImpact ? 1.28 : 1.18;
        this.scaleY = hardImpact ? 0.76 : 0.84;
        this.emitBurst(this.x, this.y - 2, this.skin.primary, hardImpact ? 9 : 5, 110);
      }
    } else if (supportY === null || this.y < supportY - 2) {
      this.isGrounded = false;
    }

    // Check abyss fall death
    if (this.y > groundY + 145) {
      events.fellInGap = true;
    }

    // Spring squash/stretch smoothly back to 1,1
    const recover = Math.min(1, dt * 14);
    this.scaleX += (1 - this.scaleX) * recover;
    this.scaleY += (1 - this.scaleY) * recover;

    // Expressive tilt & sprint bobbing
    let bobY = 0;
    let targetRot = 0.08; // sleek forward sprint lean
    if (this.isGrounded) {
      this.runBobPhase += dt * (worldSpeed * 0.032);
      bobY = Math.sin(this.runBobPhase) * 2.4;
      targetRot = 0.07 + Math.sin(this.runBobPhase * 0.5) * 0.04;
    } else {
      targetRot = Math.max(-0.34, Math.min(0.42, this.vy * 0.00046));
    }

    const displayCenterY = this.y - this.size * 0.5 + bobY;
    this.container.setPosition(this.x, displayCenterY);
    this.sprite.setScale(this.baseSpriteScaleX * this.scaleX, this.baseSpriteScaleY * this.scaleY);
    this.sprite.setRotation(this.sprite.rotation + (targetRot - this.sprite.rotation) * Math.min(1, dt * 15));

    // Shield visual
    this.shieldSprite.setVisible(shieldActive);
    if (shieldActive) {
      this.shieldSprite.rotation += dt * 1.9;
      const pulse = 1 + Math.sin(timeSec * 6.5) * 0.06;
      this.shieldSprite.setScale(pulse);
    }

    // Aura color reflects active power-up priority
    if (overdriveActive) {
      this.aura.setTint(0xff6b00);
      this.aura.setAlpha(0.55 + Math.sin(timeSec * 14) * 0.14);
      this.aura.setScale(3.4);
    } else if (slowMoActive) {
      this.aura.setTint(0xc06cff);
      this.aura.setAlpha(0.45);
      this.aura.setScale(3.0);
    } else if (doubleJumpActive) {
      this.aura.setTint(0x4dff88);
      this.aura.setAlpha(0.38);
      this.aura.setScale(2.9);
    } else {
      this.aura.setTint(Phaser.Display.Color.HexStringToColor(this.skin.glow).color);
      this.aura.setAlpha(0.28);
      this.aura.setScale(2.7);
    }

    // Brief blink when invulnerable after Shield shatter
    if (invulnActive) {
      this.container.setAlpha(Math.sin(timeSec * 36) > 0 ? 1 : 0.35);
    } else {
      this.container.setAlpha(1);
    }

    // Update trail visual
    this._updateTrail(dt, worldSpeed, displayCenterY, overdriveActive);

    return events;
  }

  grantMidAirDoubleJump() {
    this.airJumpAvailable = true;
    this._justGotDoubleJump = true;
  }

  updateIdleAnimation(dt, groundY, timeSec) {
    this.runBobPhase += dt * 7.5;
    const bobY = Math.sin(this.runBobPhase) * 3.2;
    this.y = groundY;
    this.container.setPosition(this.x, groundY - this.size * 0.5 + bobY);
    this.sprite.setRotation(0.08 + Math.sin(timeSec * 3) * 0.04);
    this.sprite.setScale(this.baseSpriteScaleX, this.baseSpriteScaleY);
    this.shieldSprite.setVisible(false);
    this._updateTrail(dt, 340, groundY - this.size * 0.5 + bobY, false);
  }

  _updateTrail(dt, worldSpeed, centerY, overdriveActive) {
    // Scroll existing trail points left with world motion
    const dx = worldSpeed * dt;
    for (let i = 0; i < this.trailPoints.length; i++) {
      this.trailPoints[i].x -= dx;
      this.trailPoints[i].age += dt;
    }

    this.trailEmitAccum += dt;
    if (this.trailEmitAccum >= 0.016) {
      this.trailEmitAccum = 0;
      this.trailPoints.unshift({
        x: this.x - 14,
        y: centerY + (this.trail.style === 'zigzag' ? (Math.random() - 0.5) * 14 : 0),
        age: 0,
        seed: Math.random()
      });
      if (this.trailPoints.length > 26) {
        this.trailPoints.pop();
      }
    }

    // Update Overdrive or Afterimage ghost silhouettes
    for (let i = this.ghostPool.length - 1; i >= 0; i--) {
      const g = this.ghostPool[i];
      g.x -= dx;
      g.alpha -= dt * 3.4;
      if (g.alpha <= 0.02) {
        g.destroy();
        this.ghostPool.splice(i, 1);
      }
    }

    // Spawn ghost silhouettes on a steady interval
    this.ghostEmitAccum += dt;
    if ((this.trail.style === 'ghost' || overdriveActive) && this.ghostEmitAccum >= (overdriveActive ? 0.048 : 0.075)) {
      this.ghostEmitAccum = 0;
      const ghost = this.scene.add.image(this.x, centerY, `player_${this.skin.id}`);
      ghost.setDisplaySize(this.size + 12, this.size + 12);
      ghost.setAlpha(overdriveActive ? 0.52 : 0.34);
      ghost.setTint(overdriveActive ? 0xff6b00 : Phaser.Display.Color.HexStringToColor(this.trail.colors[0]).color);
      ghost.setRotation(this.sprite.rotation);
      ghost.setDepth(16);
      this.ghostPool.push(ghost);
    }

    // Render ribbon / sparks / zigzag / rainbow
    const g = this.trailGraphics;
    g.clear();
    if (this.trailPoints.length < 2) return;

    const style = overdriveActive ? 'rainbow' : this.trail.style;
    const colors = overdriveActive ? ['#ff6b00', '#ffe600', '#ff2df7'] : this.trail.colors;

    if (style === 'sparks') {
      for (let i = 0; i < this.trailPoints.length; i++) {
        const pt = this.trailPoints[i];
        const t = 1 - i / this.trailPoints.length;
        const cHex = colors[i % colors.length];
        const c = Phaser.Display.Color.HexStringToColor(cHex).color;
        g.fillStyle(c, t * 0.9);
        const r = Math.max(1.5, t * 6);
        const jitterY = Math.sin(pt.seed * 20 + pt.age * 10) * (1 - t) * 18;
        g.fillCircle(pt.x, pt.y + jitterY, r);
      }
      return;
    }

    // Tapered segmented line trail
    for (let i = 0; i < this.trailPoints.length - 1; i++) {
      const p1 = this.trailPoints[i];
      const p2 = this.trailPoints[i + 1];
      const t = 1 - i / this.trailPoints.length;
      const colorIdx = Math.min(colors.length - 1, Math.floor((i / this.trailPoints.length) * colors.length));
      const c = Phaser.Display.Color.HexStringToColor(colors[colorIdx]).color;

      const width = style === 'zigzag' ? Math.max(2, t * 8) : Math.max(2, t * 18);
      g.lineStyle(width, c, t * (style === 'ghost' ? 0.35 : 0.72));
      g.beginPath();
      g.moveTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.strokePath();
    }
  }

  emitBurst(x, y, hexColor, count = 10, maxSpeed = 200) {
    const color = Phaser.Display.Color.HexStringToColor(hexColor).color;
    this.burstEmitter.setParticleTint(color);
    this.burstEmitter.setParticleSpeed(maxSpeed * 0.35, maxSpeed);
    this.burstEmitter.explode(count, x, y);
  }

  emitDeathExplosion() {
    this.emitBurst(this.x, this.y - this.size * 0.5, this.skin.primary, 24, 380);
    this.emitBurst(this.x, this.y - this.size * 0.5, '#ff2df7', 18, 320);
    this.container.setVisible(false);
    this.trailGraphics.clear();
  }

  getHitbox() {
    return getPlayerHitbox(this.x, this.y, this.size);
  }

  destroy() {
    this._clearGhosts();
    this.container.destroy();
    this.trailGraphics.destroy();
    this.burstEmitter.destroy();
  }
}
