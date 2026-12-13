import { Howl, Howler } from 'howler';

/**
 * Complete audio engine backed by Howler.js.
 * - Independent Master, Music, and SFX volume channels
 * - Global mute/unmute (plus CrazyGames platform mute override)
 * - Strictly defers audio unlock & playback until user interaction
 */
export class AudioManager {
  constructor(initialSettings) {
    this.masterVolume = initialSettings.masterVolume ?? 0.8;
    this.musicVolume = initialSettings.musicVolume ?? 0.45;
    this.sfxVolume = initialSettings.sfxVolume ?? 0.85;
    this.userMuted = Boolean(initialSettings.muted);
    this.platformMuted = false;
    this.unlocked = false;
    this.musicPlaying = false;
    this.sounds = {};
    this.music = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const sfxDefinitions = {
      click: './assets/audio/click.wav',
      transition: './assets/audio/transition.wav',
      moveX: './assets/audio/move_x.wav',
      moveO: './assets/audio/move_o.wav',
      win: './assets/audio/win.wav',
      lose: './assets/audio/lose.wav',
      draw: './assets/audio/draw.wav',
      achievement: './assets/audio/achievement.wav'
    };

    for (const [key, src] of Object.entries(sfxDefinitions)) {
      this.sounds[key] = new Howl({
        src: [src],
        preload: true,
        volume: this.sfxVolume
      });
    }

    this.music = new Howl({
      src: ['./assets/audio/ambient.wav'],
      loop: true,
      preload: true,
      volume: this.musicVolume
    });

    this.#applyVolumes();
  }

  /**
   * Must be invoked inside or after a user gesture so browser autoplay policies are respected.
   */
  unlockAndStartMusic() {
    if (!this.initialized) this.init();
    this.unlocked = true;

    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume().catch(() => {});
    }

    if (this.music && !this.musicPlaying && !this.isMuted() && this.musicVolume > 0) {
      this.music.play();
      this.musicPlaying = true;
    }
  }

  play(key) {
    if (!this.unlocked || this.isMuted() || this.sfxVolume <= 0 || this.masterVolume <= 0) {
      return;
    }
    const sound = this.sounds[key];
    if (sound) {
      sound.play();
    }
  }

  isMuted() {
    return this.userMuted || this.platformMuted;
  }

  setMasterVolume(val) {
    this.masterVolume = Math.min(1, Math.max(0, Number(val) || 0));
    this.#applyVolumes();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.min(1, Math.max(0, Number(val) || 0));
    this.#applyVolumes();
    if (this.unlocked && this.music && !this.musicPlaying && !this.isMuted() && this.musicVolume > 0) {
      this.music.play();
      this.musicPlaying = true;
    }
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.min(1, Math.max(0, Number(val) || 0));
    this.#applyVolumes();
  }

  setMuted(muted) {
    this.userMuted = Boolean(muted);
    this.#applyVolumes();
  }

  setPlatformMuted(muted) {
    this.platformMuted = Boolean(muted);
    this.#applyVolumes();
  }

  pauseAll() {
    Howler.mute(true);
  }

  resumeAll() {
    this.#applyVolumes();
  }

  #applyVolumes() {
    const muted = this.isMuted();
    Howler.mute(muted);
    Howler.volume(muted ? 0 : this.masterVolume);

    for (const sound of Object.values(this.sounds)) {
      sound.volume(this.sfxVolume);
    }

    if (this.music) {
      this.music.volume(this.musicVolume);
      if (this.unlocked && !muted && this.musicVolume > 0 && !this.musicPlaying) {
        this.music.play();
        this.musicPlaying = true;
      }
    }
  }

  destroy() {
    for (const sound of Object.values(this.sounds)) {
      sound.unload();
    }
    if (this.music) {
      this.music.unload();
    }
    this.sounds = {};
    this.music = null;
    this.musicPlaying = false;
  }
}
