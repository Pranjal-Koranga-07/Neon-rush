import Phaser from 'phaser';
import { PALETTE } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';
import { AudioManager } from './systems/AudioManager.js';
import { GameManager } from './systems/GameManager.js';
import { ProgressionManager } from './systems/ProgressionManager.js';
import { UIManager } from './ui/UIManager.js';

/**
 * NEON RUSH application entry point.
 * Instantiates core services (persistence, audio, state machine, UI) and
 * mounts the responsive Phaser 3 canvas.
 */
function bootstrap() {
  const progression = new ProgressionManager();
  const settings = progression.getSettings();
  const audio = new AudioManager({
    sfxEnabled: settings.sfxEnabled,
    musicEnabled: settings.musicEnabled
  });

  const uiLayer = document.getElementById('ui-layer');
  const ui = new UIManager(uiLayer, progression, audio);

  const gameManager = new GameManager({
    onStateChange: (nextState, payload) => {
      ui.renderState(nextState, payload);
    }
  });

  const config = {
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: PALETTE.skyTop,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance'
    },
    scene: [BootScene, GameScene]
  };

  const game = new Phaser.Game(config);
  game.registry.set('services', {
    gameManager,
    progression,
    audio,
    ui
  });
}

bootstrap();
