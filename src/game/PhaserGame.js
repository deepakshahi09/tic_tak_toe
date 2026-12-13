import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { BackgroundScene } from './scenes/BackgroundScene.js';
import { ArenaScene } from './scenes/ArenaScene.js';
import { THEME } from '../config/constants.js';

/**
 * Manages the Phaser 3 Game instance, scene accessors, and lifecycle pause/resume.
 */
export class PhaserGameController {
  constructor(parentElement, onReady) {
    this.parentElement = parentElement;
    this.onReady = onReady;
    this.game = null;
  }

  init() {
    if (this.game) return;

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: this.parentElement,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: THEME.bgDeep,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [BootScene, BackgroundScene, ArenaScene],
      audio: {
        noAudio: true // Managed exclusively by Howler.js AudioManager
      }
    });

    this.game.registry.set('onPhaserReady', () => {
      if (typeof this.onReady === 'function') {
        this.onReady();
      }
    });
  }

  getBackgroundScene() {
    return this.game?.scene?.getScene('BackgroundScene') || null;
  }

  getArenaScene() {
    return this.game?.scene?.getScene('ArenaScene') || null;
  }

  pause() {
    if (!this.game) return;
    this.game.loop.sleep();
  }

  resume() {
    if (!this.game) return;
    this.game.loop.wake();
  }

  destroy() {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
  }
}
