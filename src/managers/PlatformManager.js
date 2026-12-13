/**
 * Isolated platform integration layer.
 * Supports CrazyGames HTML5 SDK v3 when hosted on CrazyGames,
 * while remaining 100% standalone and platform-independent elsewhere.
 */
export class PlatformManager {
  constructor() {
    this.sdk = null;
    this.isCrazyGames = false;
    this.initialized = false;
    this.gameplayActive = false;
    this.listeners = {
      muteChange: new Set(),
      pauseChange: new Set()
    };
    this.#settingsListener = this.#handleSDKSettingsChange.bind(this);
    this.#visibilityListener = this.#handleVisibilityChange.bind(this);
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.#visibilityListener);
    }

    const cgSdk = typeof window !== 'undefined' ? window.CrazyGames?.SDK : null;
    if (cgSdk && typeof cgSdk.init === 'function') {
      try {
        await cgSdk.init();
        this.sdk = cgSdk;
        this.isCrazyGames = true;

        const currentSettings = this.sdk.game?.settings;
        if (currentSettings?.muteAudio !== undefined) {
          this.#emit('muteChange', Boolean(currentSettings.muteAudio));
        }
        if (typeof this.sdk.game?.addSettingsChangeListener === 'function') {
          this.sdk.game.addSettingsChangeListener(this.#settingsListener);
        }
      } catch {
        // Standalone fallback if SDK initialization fails outside CrazyGames
        this.sdk = null;
        this.isCrazyGames = false;
      }
    }
  }

  loadingStart() {
    try {
      this.sdk?.game?.loadingStart?.();
    } catch {
      // Ignore outside platform
    }
  }

  loadingStop() {
    try {
      this.sdk?.game?.loadingStop?.();
    } catch {
      // Ignore outside platform
    }
  }

  gameplayStart() {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      this.sdk?.game?.gameplayStart?.();
    } catch {
      // Ignore outside platform
    }
  }

  gameplayStop() {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      this.sdk?.game?.gameplayStop?.();
    } catch {
      // Ignore outside platform
    }
  }

  happytime() {
    try {
      this.sdk?.game?.happytime?.();
    } catch {
      // Ignore outside platform
    }
  }

  onMuteChange(callback) {
    this.listeners.muteChange.add(callback);
    return () => this.listeners.muteChange.delete(callback);
  }

  onPauseChange(callback) {
    this.listeners.pauseChange.add(callback);
    return () => this.listeners.pauseChange.delete(callback);
  }

  #handleSDKSettingsChange(settings) {
    if (settings && settings.muteAudio !== undefined) {
      this.#emit('muteChange', Boolean(settings.muteAudio));
    }
  }

  #handleVisibilityChange() {
    if (typeof document === 'undefined') return;
    const isHidden = document.hidden;
    this.#emit('pauseChange', isHidden);
    if (isHidden && this.gameplayActive) {
      try {
        this.sdk?.game?.gameplayStop?.();
      } catch {
        // Ignore
      }
    }
  }

  #emit(event, payload) {
    for (const cb of this.listeners[event]) {
      try {
        cb(payload);
      } catch {
        // Isolate listener errors
      }
    }
  }

  destroy() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.#visibilityListener);
    }
    try {
      this.sdk?.game?.removeSettingsChangeListener?.(this.#settingsListener);
    } catch {
      // Ignore
    }
  }

  #settingsListener;
  #visibilityListener;
}
