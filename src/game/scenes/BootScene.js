import Phaser from 'phaser';

/**
 * Generates crisp procedural textures for particles and confetti
 * so Phaser scenes have zero external image dependencies or broken links.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.#createSoftParticleTexture();
    this.#createConfettiTexture();

    this.scene.launch('BackgroundScene');
    this.scene.launch('ArenaScene');

    const onReady = this.registry.get('onPhaserReady');
    if (typeof onReady === 'function') {
      onReady();
    }
  }

  #createSoftParticleTexture() {
    if (this.textures.exists('soft-particle')) return;
    const size = 32;
    const canvas = this.textures.createCanvas('soft-particle', size, size);
    const ctx = canvas.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvas.refresh();
  }

  #createConfettiTexture() {
    if (this.textures.exists('confetti-shard')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(0, 0, 12, 7, 2);
    g.generateTexture('confetti-shard', 12, 7);
    g.destroy();
  }
}
