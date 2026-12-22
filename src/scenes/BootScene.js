import Phaser from 'phaser';
import { AssetManager } from '../systems/AssetManager.js';

/**
 * BootScene generates all procedural neon assets (or preserves any custom
 * PNG/SVG sprites preloaded here under the same texture keys) and launches GameScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // To override any procedural sprite with custom art in public/assets/sprites/,
    // add this.load.image('obs_spike', './assets/sprites/spike.png') here.
  }

  create() {
    AssetManager.generateAll(this);
    this.scene.start('GameScene');
  }
}
