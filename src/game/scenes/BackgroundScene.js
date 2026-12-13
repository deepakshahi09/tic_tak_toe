import Phaser from 'phaser';
import { THEME } from '../../config/constants.js';

/**
 * Quiet architectural canvas backdrop:
 * Matte obsidian surface with subtle coordinate grid intersections.
 * Intentionally avoids distracting floating blobs and infinite particle loops.
 */
export class BackgroundScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BackgroundScene' });
    this.reducedMotion = false;
    this.backdropGraphics = null;
  }

  create() {
    this.backdropGraphics = this.add.graphics();
    this.#drawBackdrop(this.scale.width, this.scale.height);

    this.scale.on('resize', this.#handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.#handleResize, this);
    });
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  #handleResize(gameSize) {
    this.#drawBackdrop(gameSize.width, gameSize.height);
  }

  #drawBackdrop(width, height) {
    const g = this.backdropGraphics;
    if (!g) return;
    g.clear();

    g.fillStyle(THEME.bgDeep, 1);
    g.fillRect(0, 0, width, height);

    // Subtle hairline grid + precision dot intersections
    const step = 40;
    g.lineStyle(1, 0xffffff, 0.025);
    for (let x = step; x < width; x += step) {
      g.lineBetween(x, 0, x, height);
    }
    for (let y = step; y < height; y += step) {
      g.lineBetween(0, y, width, y);
    }

    g.fillStyle(0xffffff, 0.06);
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        g.fillRect(x - 0.5, y - 0.5, 1.5, 1.5);
      }
    }
  }
}
