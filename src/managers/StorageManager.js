import { DEFAULT_SETTINGS, DIFFICULTIES, GAME_MODES, PLAYERS, STORAGE_KEYS } from '../config/constants.js';

export function createDefaultStats() {
  return {
    totalMatches: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    currentStreak: 0,
    bestStreak: 0,
    impossibleDraws: 0,
    byDifficulty: {
      [DIFFICULTIES.EASY]: { played: 0, wins: 0, losses: 0, draws: 0 },
      [DIFFICULTIES.MEDIUM]: { played: 0, wins: 0, losses: 0, draws: 0 },
      [DIFFICULTIES.IMPOSSIBLE]: { played: 0, wins: 0, losses: 0, draws: 0 }
    },
    localMatches: 0
  };
}

function clamp01(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}

function sanitizeCount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

/**
 * Resilient localStorage persistence layer with memory fallback and schema validation.
 */
export class StorageManager {
  constructor(storage = null) {
    this.memoryFallback = new Map();
    this.storage = storage || this.#resolveStorage();
  }

  #resolveStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const probeKey = '__ttt_ua_probe__';
        window.localStorage.setItem(probeKey, '1');
        window.localStorage.removeItem(probeKey);
        return window.localStorage;
      }
    } catch {
      // Fall back to in-memory storage in restricted environments
    }
    return null;
  }

  #readRaw(key) {
    try {
      if (this.storage) {
        return this.storage.getItem(key);
      }
      return this.memoryFallback.get(key) ?? null;
    } catch {
      return this.memoryFallback.get(key) ?? null;
    }
  }

  #writeRaw(key, value) {
    try {
      if (this.storage) {
        this.storage.setItem(key, value);
      } else {
        this.memoryFallback.set(key, value);
      }
      return true;
    } catch {
      this.memoryFallback.set(key, value);
      return false;
    }
  }

  #safeParse(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  loadSettings() {
    const parsed = this.#safeParse(this.#readRaw(STORAGE_KEYS.SETTINGS));
    if (!parsed) {
      return {
        ...DEFAULT_SETTINGS,
        lastLocalNames: { ...DEFAULT_SETTINGS.lastLocalNames }
      };
    }

    const validModes = Object.values(GAME_MODES);
    const validDiffs = Object.values(DIFFICULTIES);
    const validSymbols = Object.values(PLAYERS);

    return {
      masterVolume: clamp01(parsed.masterVolume, DEFAULT_SETTINGS.masterVolume),
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      muted: Boolean(parsed.muted),
      reducedMotion: Boolean(parsed.reducedMotion),
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.trim().slice(0, 18)
          : DEFAULT_SETTINGS.playerName,
      lastMode: validModes.includes(parsed.lastMode) ? parsed.lastMode : DEFAULT_SETTINGS.lastMode,
      lastDifficulty: validDiffs.includes(parsed.lastDifficulty)
        ? parsed.lastDifficulty
        : DEFAULT_SETTINGS.lastDifficulty,
      lastPlayerSymbol: validSymbols.includes(parsed.lastPlayerSymbol)
        ? parsed.lastPlayerSymbol
        : DEFAULT_SETTINGS.lastPlayerSymbol,
      lastLocalNames: {
        X:
          parsed.lastLocalNames && typeof parsed.lastLocalNames.X === 'string' && parsed.lastLocalNames.X.trim()
            ? parsed.lastLocalNames.X.trim().slice(0, 18)
            : DEFAULT_SETTINGS.lastLocalNames.X,
        O:
          parsed.lastLocalNames && typeof parsed.lastLocalNames.O === 'string' && parsed.lastLocalNames.O.trim()
            ? parsed.lastLocalNames.O.trim().slice(0, 18)
            : DEFAULT_SETTINGS.lastLocalNames.O
      }
    };
  }

  saveSettings(settings) {
    const sanitized = {
      ...DEFAULT_SETTINGS,
      ...settings,
      masterVolume: clamp01(settings?.masterVolume, DEFAULT_SETTINGS.masterVolume),
      musicVolume: clamp01(settings?.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clamp01(settings?.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      muted: Boolean(settings?.muted),
      reducedMotion: Boolean(settings?.reducedMotion)
    };
    this.#writeRaw(STORAGE_KEYS.SETTINGS, JSON.stringify(sanitized));
    return sanitized;
  }

  loadStats() {
    const defaults = createDefaultStats();
    const parsed = this.#safeParse(this.#readRaw(STORAGE_KEYS.STATS));
    if (!parsed) return defaults;

    const sanitizeDiff = (diffKey) => {
      const src = parsed.byDifficulty?.[diffKey];
      return {
        played: sanitizeCount(src?.played),
        wins: sanitizeCount(src?.wins),
        losses: sanitizeCount(src?.losses),
        draws: sanitizeCount(src?.draws)
      };
    };

    const currentStreak = sanitizeCount(parsed.currentStreak);
    const bestStreak = Math.max(currentStreak, sanitizeCount(parsed.bestStreak));

    return {
      totalMatches: sanitizeCount(parsed.totalMatches),
      wins: sanitizeCount(parsed.wins),
      losses: sanitizeCount(parsed.losses),
      draws: sanitizeCount(parsed.draws),
      currentStreak,
      bestStreak,
      impossibleDraws: sanitizeCount(parsed.impossibleDraws),
      byDifficulty: {
        [DIFFICULTIES.EASY]: sanitizeDiff(DIFFICULTIES.EASY),
        [DIFFICULTIES.MEDIUM]: sanitizeDiff(DIFFICULTIES.MEDIUM),
        [DIFFICULTIES.IMPOSSIBLE]: sanitizeDiff(DIFFICULTIES.IMPOSSIBLE)
      },
      localMatches: sanitizeCount(parsed.localMatches)
    };
  }

  saveStats(stats) {
    this.#writeRaw(STORAGE_KEYS.STATS, JSON.stringify(stats));
    return stats;
  }

  resetStats() {
    const fresh = createDefaultStats();
    this.saveStats(fresh);
    this.saveAchievements({ unlocked: {} });
    this.saveHistory([]);
    return fresh;
  }

  loadAchievements() {
    const parsed = this.#safeParse(this.#readRaw(STORAGE_KEYS.ACHIEVEMENTS));
    if (!parsed || typeof parsed.unlocked !== 'object' || parsed.unlocked === null) {
      return { unlocked: {} };
    }
    const cleanUnlocked = {};
    for (const [id, ts] of Object.entries(parsed.unlocked)) {
      if (typeof id === 'string' && Number.isFinite(Number(ts))) {
        cleanUnlocked[id] = Number(ts);
      }
    }
    return { unlocked: cleanUnlocked };
  }

  saveAchievements(achievements) {
    this.#writeRaw(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(achievements));
    return achievements;
  }

  loadHistory() {
    const parsed = this.#safeParse(this.#readRaw(STORAGE_KEYS.HISTORY));
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 30);
  }

  saveHistory(history) {
    const trimmed = Array.isArray(history) ? history.slice(0, 30) : [];
    this.#writeRaw(STORAGE_KEYS.HISTORY, JSON.stringify(trimmed));
    return trimmed;
  }
}
