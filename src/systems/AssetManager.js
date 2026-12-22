import { OBSTACLE_DIMS, PALETTE } from '../config/gameConfig.js';
import { POWER_UP_LIST } from '../config/powerUpsConfig.js';
import { SKINS } from '../config/skinsConfig.js';

/**
 * Generates crisp, high-DPI procedural neon textures into Phaser's texture cache.
 *
 * To replace any procedural sprite with hand-drawn art later:
 * 1. Preload your PNG/SVG in BootScene under the same texture key.
 * 2. Because every helper checks `if (scene.textures.exists(key)) return;`,
 *    your custom asset will seamlessly override the procedural one.
 */
export class AssetManager {
  static generateAll(scene) {
    this._generateParticles(scene);
    this._generateSpike(scene);
    this._generateSaw(scene);
    this._generateDrone(scene);
    this._generateCoin(scene);
    this._generateEnergyOrb(scene);
    this._generatePowerUps(scene);
    this._generateShieldRing(scene);
    this._generatePlayerSkins(scene);
  }

  static _makeCanvas(scene, key, width, height, drawFn) {
    if (scene.textures.exists(key)) return;
    const canvasTex = scene.textures.createCanvas(key, width, height);
    const ctx = canvasTex.getContext();
    drawFn(ctx, width, height);
    canvasTex.refresh();
  }

  static _generateParticles(scene) {
    this._makeCanvas(scene, 'particle_glow', 32, 32, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.38, 'rgba(255,255,255,0.68)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    this._makeCanvas(scene, 'particle_diamond', 20, 20, (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
    });
  }

  static _generateSpike(scene) {
    const w = OBSTACLE_DIMS.spikeWidth + 16;
    const h = OBSTACLE_DIMS.spikeHeight + 14;
    this._makeCanvas(scene, 'obs_spike', w, h, (ctx) => {
      const cx = w / 2;
      const base = h - 4;
      const top = base - OBSTACLE_DIMS.spikeHeight;
      const half = OBSTACLE_DIMS.spikeWidth / 2;

      ctx.save();
      ctx.shadowColor = PALETTE.hazard;
      ctx.shadowBlur = 12;

      const grad = ctx.createLinearGradient(cx, top, cx, base);
      grad.addColorStop(0, '#ff9ebb');
      grad.addColorStop(0.35, PALETTE.hazard);
      grad.addColorStop(1, '#58062a');

      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx + half, base);
      ctx.lineTo(cx - half, base);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#ffdfeb';
      ctx.stroke();

      // Inner crystal facet
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(cx, top + 6);
      ctx.lineTo(cx + half * 0.42, base - 2);
      ctx.lineTo(cx, base - 6);
      ctx.lineTo(cx - half * 0.42, base - 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fill();
      ctx.restore();
    });
  }

  static _generateSaw(scene) {
    const r = OBSTACLE_DIMS.sawRadius;
    const size = r * 2 + 24;
    this._makeCanvas(scene, 'obs_saw', size, size, (ctx) => {
      const c = size / 2;
      ctx.save();
      ctx.translate(c, c);
      ctx.shadowColor = PALETTE.magenta;
      ctx.shadowBlur = 14;

      // 8-tooth razor star
      const teeth = 8;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? r + 3 : r * 0.62;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, r + 2);
      grad.addColorStop(0, '#fff0f7');
      grad.addColorStop(0.35, PALETTE.hazard);
      grad.addColorStop(1, '#5a083e');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff9ef8';
      ctx.stroke();

      // Inner spinning ring
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#140624';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = PALETTE.yellow;
      ctx.stroke();

      // Glowing hub
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    });
  }

  static _generateDrone(scene) {
    const w = OBSTACLE_DIMS.droneWidth + 20;
    const h = OBSTACLE_DIMS.droneHeight + 20;
    this._makeCanvas(scene, 'obs_drone', w, h, (ctx) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = PALETTE.orange;
      ctx.shadowBlur = 12;

      // Swept neon wings
      ctx.beginPath();
      ctx.moveTo(-25, 0);
      ctx.lineTo(-10, -14);
      ctx.lineTo(14, -14);
      ctx.lineTo(25, 0);
      ctx.lineTo(14, 14);
      ctx.lineTo(-10, 14);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -14, 0, 14);
      grad.addColorStop(0, '#ff9d2e');
      grad.addColorStop(0.5, '#ff2a6d');
      grad.addColorStop(1, '#4c0726');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#ffe2bf';
      ctx.stroke();

      // Visor slit
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#12061c';
      ctx.fillRect(-16, -4.5, 22, 9);
      ctx.fillStyle = PALETTE.yellow;
      ctx.shadowColor = PALETTE.yellow;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(-8, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Side energy fins
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff2df7';
      ctx.fillRect(10, -6, 6, 12);
      ctx.restore();
    });
  }

  static _generateCoin(scene) {
    this._makeCanvas(scene, 'coin', 40, 40, (ctx, w, h) => {
      const c = w / 2;
      ctx.save();
      ctx.translate(c, c);
      ctx.shadowColor = PALETTE.yellow;
      ctx.shadowBlur = 11;

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const x = Math.cos(a) * 12;
        const y = Math.sin(a) * 12;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(-10, -10, 10, 10);
      grad.addColorStop(0, '#fff99e');
      grad.addColorStop(0.55, PALETTE.yellow);
      grad.addColorStop(1, '#ff9800');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Inner diamond
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 0);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-4.2, 0);
      ctx.closePath();
      ctx.fillStyle = '#fffce0';
      ctx.fill();
      ctx.restore();
    });
  }

  static _generateEnergyOrb(scene) {
    this._makeCanvas(scene, 'energy_orb', 48, 48, (ctx, w) => {
      const c = w / 2;
      ctx.save();
      ctx.translate(c, c);
      ctx.shadowColor = PALETTE.cyan;
      ctx.shadowBlur = 14;

      // Outer halo
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 20);
      halo.addColorStop(0, 'rgba(0,245,255,0.95)');
      halo.addColorStop(0.5, 'rgba(255,45,247,0.45)');
      halo.addColorStop(1, 'rgba(0,245,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();

      // Star gem
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 13 : 6;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#e8ffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.cyan;
      ctx.stroke();
      ctx.restore();
    });
  }

  static _generatePowerUps(scene) {
    for (const pu of POWER_UP_LIST) {
      this._makeCanvas(scene, pu.textureKey, 64, 64, (ctx, w) => {
        const c = w / 2;
        ctx.save();
        ctx.translate(c, c);
        ctx.shadowColor = pu.color;
        ctx.shadowBlur = 16;

        // Hexagonal capsule
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const x = Math.cos(a) * 20;
          const y = Math.sin(a) * 20;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = '#0d0924';
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = pu.color;
        ctx.stroke();

        // Inner tinted glow
        ctx.shadowBlur = 0;
        ctx.fillStyle = pu.color;
        ctx.globalAlpha = 0.22;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Distinct geometric icon per power-up
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (pu.id === 'SHIELD') {
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(8.5, -6);
          ctx.lineTo(7, 3.5);
          ctx.lineTo(0, 10.5);
          ctx.lineTo(-7, 3.5);
          ctx.lineTo(-8.5, -6);
          ctx.closePath();
          ctx.stroke();
        } else if (pu.id === 'MAGNET') {
          ctx.beginPath();
          ctx.arc(0, -1, 7.5, Math.PI, 0, false);
          ctx.lineTo(7.5, 8);
          ctx.moveTo(-7.5, -1);
          ctx.lineTo(-7.5, 8);
          ctx.stroke();
          ctx.fillStyle = pu.color;
          ctx.fillRect(-9.5, 5, 4, 4);
          ctx.fillRect(5.5, 5, 4, 4);
        } else if (pu.id === 'OVERDRIVE') {
          ctx.beginPath();
          ctx.moveTo(2, -11);
          ctx.lineTo(-6, 1);
          ctx.lineTo(0.5, 1);
          ctx.lineTo(-2.5, 11);
          ctx.lineTo(7, -2);
          ctx.lineTo(0.5, -2);
          ctx.closePath();
          ctx.fill();
        } else if (pu.id === 'DOUBLE_JUMP') {
          ctx.beginPath();
          ctx.moveTo(-8, 1);
          ctx.lineTo(0, -7);
          ctx.lineTo(8, 1);
          ctx.moveTo(-8, 8.5);
          ctx.lineTo(0, 0.5);
          ctx.lineTo(8, 8.5);
          ctx.stroke();
        } else if (pu.id === 'SLOW_MOTION') {
          ctx.beginPath();
          ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(0, 0.5);
          ctx.lineTo(4.5, 3);
          ctx.stroke();
        }

        ctx.restore();
      });
    }
  }

  static _generateShieldRing(scene) {
    this._makeCanvas(scene, 'fx_shield_ring', 92, 92, (ctx, w) => {
      const c = w / 2;
      ctx.save();
      ctx.translate(c, c);
      ctx.shadowColor = PALETTE.cyan;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.stroke();

      ctx.setLineDash([]);
      const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, 36);
      grad.addColorStop(0, 'rgba(0,245,255,0)');
      grad.addColorStop(0.85, 'rgba(0,245,255,0.16)');
      grad.addColorStop(1, 'rgba(0,245,255,0.42)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  static _generatePlayerSkins(scene) {
    for (const skin of SKINS) {
      const key = `player_${skin.id}`;
      this._makeCanvas(scene, key, 64, 64, (ctx, w) => {
        const c = w / 2;
        ctx.save();
        ctx.translate(c, c);
        ctx.shadowColor = skin.glow;
        ctx.shadowBlur = 12;

        const bodyGrad = ctx.createLinearGradient(-20, -20, 20, 20);
        bodyGrad.addColorStop(0, skin.primary);
        bodyGrad.addColorStop(1, skin.secondary);

        ctx.beginPath();
        if (skin.shape === 'diamond_hex') {
          ctx.moveTo(0, -21);
          ctx.lineTo(18, -10);
          ctx.lineTo(20, 10);
          ctx.lineTo(0, 21);
          ctx.lineTo(-20, 10);
          ctx.lineTo(-18, -10);
        } else if (skin.shape === 'prism') {
          ctx.moveTo(2, -22);
          ctx.lineTo(22, 2);
          ctx.lineTo(12, 20);
          ctx.lineTo(-16, 18);
          ctx.lineTo(-20, -8);
        } else if (skin.shape === 'octagon') {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + Math.PI / 8;
            const px = Math.cos(a) * 20;
            const py = Math.sin(a) * 20;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        } else if (skin.shape === 'shard') {
          ctx.moveTo(22, -2);
          ctx.lineTo(2, -20);
          ctx.lineTo(-20, -12);
          ctx.lineTo(-16, 14);
          ctx.lineTo(4, 20);
        } else if (skin.shape === 'star_core') {
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const rad = i % 2 === 0 ? 22 : 14;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        } else {
          // bevel_square
          ctx.moveTo(-14, -20);
          ctx.lineTo(14, -20);
          ctx.lineTo(20, -14);
          ctx.lineTo(20, 14);
          ctx.lineTo(14, 20);
          ctx.lineTo(-14, 20);
          ctx.lineTo(-20, 14);
          ctx.lineTo(-20, -14);
        }
        ctx.closePath();
        ctx.fillStyle = bodyGrad;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Inner dark armor plate
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.roundRect(-12, -11, 24, 22, 6);
        ctx.fillStyle = skin.core;
        ctx.fill();

        // Expressive visor slit facing right (forward)
        ctx.fillStyle = skin.eye;
        ctx.shadowColor = skin.eye;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(-2, -5.5, 16, 8, 4);
        ctx.fill();

        // Cheek energy accent
        ctx.shadowBlur = 0;
        ctx.fillStyle = skin.secondary;
        ctx.fillRect(-10, 4, 8, 3);
        ctx.restore();
      });
    }
  }
}
