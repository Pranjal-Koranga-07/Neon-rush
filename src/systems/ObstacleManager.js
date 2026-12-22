import { OBSTACLE_DIMS, PALETTE, SPEED } from '../config/gameConfig.js';
import { POWER_UP_SPAWN_RULES, POWER_UPS } from '../config/powerUpsConfig.js';
import { ObstaclePatternGenerator } from './ObstaclePatternGenerator.js';
import { circleRectOverlap, rectsOverlap, spikeRectOverlap } from './PhysicsSystem.js';

/**
 * Manages spawning, animating, rendering, recycling, and collision checks for:
 * - Floor gaps (via dynamic gap spans)
 * - Spikes, Tall Blocks (rideable tops!), Moving Drones, Rotating Saws, Pulsing Lasers
 * - Coins & Energy Orbs (with Magnet attraction)
 * - Power-Up capsules
 */
export class ObstacleManager {
  constructor(scene, powerUpManager) {
    this.scene = scene;
    this.powerUpManager = powerUpManager;
    this.generator = new ObstaclePatternGenerator();

    this.hazards = [];
    this.gaps = [];
    this.coins = [];
    this.powerUps = [];

    this.distanceSinceLastPowerUp = 0;
    this.nextPowerUpThreshold = POWER_UP_SPAWN_RULES.firstSpawnMinDistance + 240;
    this.nextPatternX = 900;
    this.totalSpawnedDistance = 0;

    // Graphics layer for blocks, laser beams, and abyss gap glows
    this.blockGraphics = scene.add.graphics();
    this.blockGraphics.setDepth(10);

    this.laserGraphics = scene.add.graphics();
    this.laserGraphics.setDepth(13);

    this.gapGraphics = scene.add.graphics();
    this.gapGraphics.setDepth(9);
  }

  reset(viewportWidth) {
    for (const h of this.hazards) {
      if (h.sprite) h.sprite.destroy();
    }
    for (const c of this.coins) {
      if (c.sprite) c.sprite.destroy();
    }
    for (const p of this.powerUps) {
      if (p.sprite) p.sprite.destroy();
    }

    this.hazards = [];
    this.gaps = [];
    this.coins = [];
    this.powerUps = [];
    this.blockGraphics.clear();
    this.laserGraphics.clear();
    this.gapGraphics.clear();

    this.generator.reset();
    this.distanceSinceLastPowerUp = 0;
    this.nextPowerUpThreshold = POWER_UP_SPAWN_RULES.firstSpawnMinDistance + Math.random() * 260;
    this.nextPatternX = viewportWidth + 140;
    this.totalSpawnedDistance = 0;
  }

  /**
   * Returns true if the floor deck has a solid segment underneath playerX.
   */
  hasGroundAt(x) {
    for (const gap of this.gaps) {
      // Generous 10px edge grace so players never clip into a gap prematurely
      if (x > gap.startX + 10 && x < gap.startX + gap.width - 10) {
        return false;
      }
    }
    return true;
  }

  /**
   * Returns the highest safe rideable Y surface beneath playerX for a falling player,
   * or null if over an open gap.
   */
  getSupportSurfaceY(playerX, playerPrevBottomY, playerHalfW, groundY) {
    let bestY = this.hasGroundAt(playerX) ? groundY : null;

    for (const h of this.hazards) {
      if (h.type !== 'block') continue;
      // Check horizontal overlap with generous platform margin
      if (playerX + playerHalfW > h.x + 2 && playerX - playerHalfW < h.x + h.width - 2) {
        const topY = groundY - h.height;
        if (playerPrevBottomY <= topY + 18) {
          if (bestY === null || topY < bestY) {
            bestY = topY;
          }
        }
      }
    }
    return bestY;
  }

  update(dt, worldSpeed, viewportWidth, groundY, tierId, naturalSpeed, playerX, playerCenterY, timeSec) {
    const dx = worldSpeed * dt;
    this.nextPatternX -= dx;
    this.distanceSinceLastPowerUp += dx;
    this.totalSpawnedDistance += dx;

    // Spawn next authored pattern once cursor approaches the right screen edge
    while (this.nextPatternX < viewportWidth + SPEED.spawnLeadPixels) {
      const pattern = this.generator.nextPattern(tierId, naturalSpeed);
      this._instantiatePattern(pattern, this.nextPatternX, groundY);
      this.nextPatternX += pattern.totalLength;
    }

    // Move & update gaps
    for (let i = this.gaps.length - 1; i >= 0; i--) {
      const gap = this.gaps[i];
      gap.startX -= dx;
      if (gap.startX + gap.width < -160) {
        this.gaps.splice(i, 1);
      }
    }

    // Move & animate hazards
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.x -= dx;

      if (h.type === 'spike' && h.sprite) {
        h.sprite.setPosition(h.x, groundY - h.height * 0.5 - 2);
      } else if (h.type === 'saw' && h.sprite) {
        const cy = groundY - h.offsetY;
        h.sprite.setPosition(h.x, cy);
        h.sprite.rotation += h.spinSpeed * dt;
      } else if (h.type === 'moving') {
        h.animTime += dt * h.frequency;
        h.currentOffsetY = h.baseOffsetY + Math.sin(h.animTime + h.phase) * h.amplitudeY;
        const cy = groundY - h.currentOffsetY;
        if (h.sprite) {
          h.sprite.setPosition(h.x + h.width * 0.5, cy);
          h.sprite.rotation = Math.cos(h.animTime + h.phase) * 0.12;
        }
      } else if (h.type === 'laser') {
        h.cycleTimer = (h.cycleTimer + dt) % h.cyclePeriod;
        const activeDur = h.cyclePeriod * h.activeRatio;
        const offDur = h.cyclePeriod - activeDur;
        if (h.cycleTimer < activeDur) {
          h.state = 'ACTIVE';
        } else if (h.cycleTimer > activeDur + offDur - h.telegraphTime) {
          h.state = 'TELEGRAPH';
        } else {
          h.state = 'OFF';
        }
      }

      const rightEdge = h.type === 'saw' ? h.x + h.radius : h.x + (h.width || 40);
      if (rightEdge < -180) {
        if (h.sprite) h.sprite.destroy();
        this.hazards.splice(i, 1);
      }
    }

    // Move coins + Magnet attraction
    const magnetRadius = this.powerUpManager.getMagnetRadius();
    const magnetPullSpeed = this.powerUpManager.getMagnetPullSpeed();

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.x -= dx;
      c.bobPhase += dt * 4.5;

      let targetY = groundY - c.offsetY + Math.sin(c.bobPhase) * 4;
      if (magnetRadius > 0) {
        const distX = playerX - c.x;
        const distY = playerCenterY - c.y;
        const dist = Math.hypot(distX, distY);
        if (dist < magnetRadius && dist > 1) {
          c.magnetized = true;
          const pull = magnetPullSpeed * dt;
          c.x += (distX / dist) * pull;
          c.y += (distY / dist) * pull;
        } else if (c.magnetized) {
          c.x += (distX / Math.max(1, dist)) * magnetPullSpeed * dt;
          c.y += (distY / Math.max(1, dist)) * magnetPullSpeed * dt;
        } else {
          c.y = targetY;
        }
      } else {
        c.magnetized = false;
        c.y = targetY;
      }

      c.sprite.setPosition(c.x, c.y);
      c.sprite.setScale(c.isEnergy ? 0.92 + Math.sin(c.bobPhase * 1.4) * 0.1 : 0.95);
      if (c.isEnergy) c.sprite.rotation += dt * 2.4;

      if (c.x < -80) {
        c.sprite.destroy();
        this.coins.splice(i, 1);
      }
    }

    // Move & bob power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.x -= dx;
      pu.bobPhase += dt * 3.8;
      pu.y = groundY - pu.offsetY + Math.sin(pu.bobPhase) * 9;
      pu.sprite.setPosition(pu.x, pu.y);
      pu.sprite.setScale(0.95 + Math.sin(pu.bobPhase * 1.6) * 0.08);
      if (pu.x < -90) {
        pu.sprite.destroy();
        this.powerUps.splice(i, 1);
      }
    }

    // Render vector geometry (blocks, pulsing lasers, abyss gap hazard edges)
    this._renderBlocks(groundY, timeSec);
    this._renderLasers(groundY, timeSec);
    this._renderGapGlows(groundY, timeSec);
  }

  _instantiatePattern(pattern, originX, groundY) {
    for (const g of pattern.gaps) {
      this.gaps.push({
        startX: originX + g.startX,
        width: g.width
      });
    }

    for (const h of pattern.hazards) {
      if (h.type === 'spike') {
        const sprite = this.scene.add.image(originX + h.x, groundY - h.height * 0.5, 'obs_spike');
        sprite.setDepth(12);
        this.hazards.push({
          ...h,
          x: originX + h.x,
          sprite
        });
      } else if (h.type === 'block') {
        this.hazards.push({
          ...h,
          x: originX + h.x,
          sprite: null
        });
      } else if (h.type === 'saw') {
        const sprite = this.scene.add.image(originX + h.x, groundY - h.offsetY, 'obs_saw');
        sprite.setDepth(12);
        this.hazards.push({
          ...h,
          x: originX + h.x,
          sprite
        });
      } else if (h.type === 'moving') {
        const sprite = this.scene.add.image(originX + h.x + h.width * 0.5, groundY - h.baseOffsetY, 'obs_drone');
        sprite.setDepth(12);
        this.hazards.push({
          ...h,
          x: originX + h.x,
          currentOffsetY: h.baseOffsetY,
          animTime: 0,
          sprite
        });
      } else if (h.type === 'laser') {
        this.hazards.push({
          ...h,
          x: originX + h.x,
          cycleTimer: (h.phase || 0) * h.cyclePeriod,
          state: 'OFF',
          sprite: null
        });
      }
    }

    for (const coin of pattern.coins) {
      const sprite = this.scene.add.image(
        originX + coin.x,
        groundY - coin.offsetY,
        coin.isEnergy ? 'energy_orb' : 'coin'
      );
      sprite.setDepth(14);
      this.coins.push({
        x: originX + coin.x,
        y: groundY - coin.offsetY,
        offsetY: coin.offsetY,
        isEnergy: Boolean(coin.isEnergy),
        bobPhase: Math.random() * Math.PI * 2,
        magnetized: false,
        sprite
      });
    }

    // Spawn a balanced floating power-up safely in the recovery zone after a pattern
    if (this.distanceSinceLastPowerUp >= this.nextPowerUpThreshold) {
      this.distanceSinceLastPowerUp = 0;
      this.nextPowerUpThreshold =
        POWER_UP_SPAWN_RULES.minSpacingPixels +
        Math.random() * (POWER_UP_SPAWN_RULES.maxSpacingPixels - POWER_UP_SPAWN_RULES.minSpacingPixels);

      const type = this.powerUpManager.pickSpawnType();
      const def = POWER_UPS[type];
      const px = originX + pattern.contentEndX + pattern.recoveryDistance * 0.45;
      const offsetY = 92; // easily reachable with or without jumping
      const sprite = this.scene.add.image(px, groundY - offsetY, def.textureKey);
      sprite.setDepth(15);
      this.powerUps.push({
        type,
        x: px,
        y: groundY - offsetY,
        offsetY,
        bobPhase: Math.random() * Math.PI * 2,
        sprite
      });
    }
  }

  _renderBlocks(groundY, timeSec) {
    const g = this.blockGraphics;
    g.clear();
    for (const h of this.hazards) {
      if (h.type !== 'block') continue;
      const topY = groundY - h.height;

      // Body
      g.fillStyle(0x160f38, 0.96);
      g.fillRect(h.x, topY, h.width, h.height);

      // Subtle vertical tech stripe
      g.fillStyle(0x281a66, 0.72);
      g.fillRect(h.x + 8, topY + 12, h.width - 16, h.height - 16);

      // Diagonal hazard chevron on front face (clearly shows lethal side)
      g.fillStyle(0xff2a6d, 0.85);
      g.fillRect(h.x, topY + 10, 6, h.height - 12);

      // Glowing safe top rail (cyan = you can land on top!)
      const pulse = 0.85 + Math.sin(timeSec * 6) * 0.15;
      g.fillStyle(0x00f5ff, pulse);
      g.fillRect(h.x - 1, topY, h.width + 2, 6);

      // Outer wireframe border
      g.lineStyle(2, 0x7b5cff, 0.85);
      g.strokeRect(h.x, topY, h.width, h.height);
    }
  }

  _renderLasers(groundY, timeSec) {
    const g = this.laserGraphics;
    g.clear();

    for (const h of this.hazards) {
      if (h.type !== 'laser') continue;
      const cy = groundY - h.offsetY;
      const leftX = h.x;
      const rightX = h.x + h.width;

      // Emitter nodes (always visible for clear spatial reading)
      g.fillStyle(0x1e1347, 1);
      g.fillRect(leftX - 10, cy - 14, 14, 28);
      g.fillRect(rightX - 4, cy - 14, 14, 28);
      g.lineStyle(2, h.state === 'ACTIVE' ? 0xff2a6d : 0x00f5ff, 0.95);
      g.strokeRect(leftX - 10, cy - 14, 14, 28);
      g.strokeRect(rightX - 4, cy - 14, 14, 28);

      // Tiny emitter diode
      g.fillStyle(h.state === 'ACTIVE' ? 0xff8fab : h.state === 'TELEGRAPH' ? 0xffe600 : 0x4dff88, 1);
      g.fillCircle(leftX + 1, cy, 4);
      g.fillCircle(rightX - 1, cy, 4);

      if (h.state === 'TELEGRAPH') {
        // Flashing yellow warning line — easy to read before beam activates
        const flicker = Math.sin(timeSec * 42) > 0 ? 0.85 : 0.3;
        g.lineStyle(3, 0xffe600, flicker);
        g.beginPath();
        g.moveTo(leftX + 4, cy);
        g.lineTo(rightX - 4, cy);
        g.strokePath();
      } else if (h.state === 'ACTIVE') {
        // Wide outer magenta glow + hot white core
        g.fillStyle(0xff2a6d, 0.32);
        g.fillRect(leftX + 4, cy - h.height * 0.85, h.width - 8, h.height * 1.7);
        g.fillStyle(0xff2a6d, 0.92);
        g.fillRect(leftX + 4, cy - h.height * 0.38, h.width - 8, h.height * 0.76);
        g.fillStyle(0xfff0f6, 1);
        g.fillRect(leftX + 4, cy - 2.5, h.width - 8, 5);
      } else {
        // Safe dashed guide hint
        g.lineStyle(1.5, 0x00f5ff, 0.22);
        g.beginPath();
        g.moveTo(leftX + 4, cy);
        g.lineTo(rightX - 4, cy);
        g.strokePath();
      }
    }
  }

  _renderGapGlows(groundY, timeSec) {
    const g = this.gapGraphics;
    g.clear();
    const pulse = 0.5 + Math.sin(timeSec * 5.2) * 0.2;
    for (const gap of this.gaps) {
      // Glowing crimson pit aura rising gently from abyss
      g.fillStyle(0xff2a6d, 0.12 * pulse);
      g.fillRect(gap.startX, groundY, gap.width, 260);
      // Glowing warning lip markers on both sides of the gap
      g.fillStyle(0xff2a6d, 0.9);
      g.fillRect(gap.startX - 5, groundY - 2, 6, 14);
      g.fillRect(gap.startX + gap.width - 1, groundY - 2, 6, 14);
    }
  }

  /**
   * Checks player collision against coins, power-ups, and lethal hazards.
   */
  checkCollisions(playerRect, groundY) {
    const result = {
      collectedCoins: [],
      collectedPowerUps: [],
      hitHazard: null
    };

    // Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      const rad = c.isEnergy ? 18 : OBSTACLE_DIMS.coinRadius + 6;
      if (circleRectOverlap(c.x, c.y, rad, playerRect)) {
        result.collectedCoins.push({ x: c.x, y: c.y, isEnergy: c.isEnergy });
        c.sprite.destroy();
        this.coins.splice(i, 1);
      }
    }

    // Power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      if (circleRectOverlap(pu.x, pu.y, OBSTACLE_DIMS.powerUpRadius + 8, playerRect)) {
        result.collectedPowerUps.push({ type: pu.type, x: pu.x, y: pu.y });
        pu.sprite.destroy();
        this.powerUps.splice(i, 1);
      }
    }

    // Hazards (forgiving inner hitboxes)
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      if (h.type === 'spike') {
        if (spikeRectOverlap(h.x, groundY, h.width, h.height, playerRect)) {
          result.hitHazard = { type: h.type, x: h.x, y: groundY - h.height * 0.5, index: i };
          break;
        }
      } else if (h.type === 'block') {
        const topY = groundY - h.height;
        // Player riding safely on top of the block does NOT die
        const frontRect = {
          left: h.x + 2,
          right: h.x + h.width - 2,
          top: topY + 12,
          bottom: groundY
        };
        if (rectsOverlap(playerRect, frontRect)) {
          result.hitHazard = { type: h.type, x: h.x + h.width * 0.5, y: topY + h.height * 0.5, index: i };
          break;
        }
      } else if (h.type === 'saw') {
        const cy = groundY - h.offsetY;
        if (circleRectOverlap(h.x, cy, h.radius * 0.72, playerRect)) {
          result.hitHazard = { type: h.type, x: h.x, y: cy, index: i };
          break;
        }
      } else if (h.type === 'moving') {
        const cx = h.x + h.width * 0.5;
        const cy = groundY - h.currentOffsetY;
        if (circleRectOverlap(cx, cy, h.height * 0.44, playerRect)) {
          result.hitHazard = { type: h.type, x: cx, y: cy, index: i };
          break;
        }
      } else if (h.type === 'laser' && h.state === 'ACTIVE') {
        const cy = groundY - h.offsetY;
        const beamRect = {
          left: h.x + 6,
          right: h.x + h.width - 6,
          top: cy - h.height * 0.34,
          bottom: cy + h.height * 0.34
        };
        if (rectsOverlap(playerRect, beamRect)) {
          result.hitHazard = { type: h.type, x: h.x + h.width * 0.5, y: cy, index: i };
          break;
        }
      }
    }

    return result;
  }

  /**
   * Shatters a hazard when absorbed by an Energy Shield so the player isn't trapped inside it.
   */
  clearHazardAt(index) {
    const h = this.hazards[index];
    if (!h || h.type === 'block') return;
    if (h.sprite) h.sprite.destroy();
    this.hazards.splice(index, 1);
  }
}
