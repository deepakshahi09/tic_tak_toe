import { ACHIEVEMENTS, DIFFICULTIES, GAME_MODES } from '../config/constants.js';

/**
 * Manages player statistics, win streaks, match history, and achievements.
 */
export class ProgressionManager {
  constructor(storageManager) {
    this.storage = storageManager;
    this.stats = this.storage.loadStats();
    this.achievementsState = this.storage.loadAchievements();
    this.history = this.storage.loadHistory();
  }

  getStats() {
    const total = this.stats.totalMatches;
    const winRate = total > 0 ? Math.round((this.stats.wins / total) * 100) : 0;
    return {
      ...this.stats,
      winRate
    };
  }

  getHistory() {
    return [...this.history];
  }

  /**
   * Computes current progress and unlock state for every achievement.
   */
  getAchievements() {
    const metrics = this.#getMetrics();
    return ACHIEVEMENTS.map((def) => {
      const unlockedAt = this.achievementsState.unlocked[def.id] || null;
      const currentValue = Math.min(def.target, metrics[def.metric] || 0);
      return {
        ...def,
        unlocked: Boolean(unlockedAt),
        unlockedAt,
        progress: unlockedAt ? def.target : currentValue,
        percent: unlockedAt ? 100 : Math.round((currentValue / def.target) * 100)
      };
    });
  }

  #getMetrics() {
    const impStats = this.stats.byDifficulty[DIFFICULTIES.IMPOSSIBLE] || { wins: 0, draws: 0 };
    // Impossible Champion unlocks on any win vs Impossible OR 3 draws vs Impossible
    const impossibleMastery = impStats.wins > 0 ? 3 : Math.min(3, impStats.draws);
    return {
      wins: this.stats.wins,
      totalMatches: this.stats.totalMatches,
      bestStreak: this.stats.bestStreak,
      impossibleMastery
    };
  }

  /**
   * Records the outcome of a finished match and returns any newly unlocked achievements.
   *
   * @param {Object} params
   * @param {'ai'|'local'} params.mode
   * @param {'easy'|'medium'|'impossible'} [params.difficulty]
   * @param {'win'|'loss'|'draw'} params.outcome - Perspective of local player (in local mode, 'win' if X/O won, 'draw' if draw)
   * @param {string} params.summaryLabel
   * @param {number} params.moveCount
   * @returns {{ stats: Object, newlyUnlocked: Array }}
   */
  recordMatch({ mode, difficulty, outcome, summaryLabel, moveCount }) {
    this.stats.totalMatches += 1;

    if (mode === GAME_MODES.AI && difficulty && this.stats.byDifficulty[difficulty]) {
      const diffBucket = this.stats.byDifficulty[difficulty];
      diffBucket.played += 1;

      if (outcome === 'win') {
        this.stats.wins += 1;
        diffBucket.wins += 1;
        this.stats.currentStreak += 1;
        if (this.stats.currentStreak > this.stats.bestStreak) {
          this.stats.bestStreak = this.stats.currentStreak;
        }
      } else if (outcome === 'loss') {
        this.stats.losses += 1;
        diffBucket.losses += 1;
        this.stats.currentStreak = 0;
      } else {
        this.stats.draws += 1;
        diffBucket.draws += 1;
        if (difficulty === DIFFICULTIES.IMPOSSIBLE) {
          this.stats.impossibleDraws += 1;
        }
      }
    } else {
      // Local multiplayer match
      this.stats.localMatches += 1;
      if (outcome === 'draw') {
        this.stats.draws += 1;
      } else {
        // Count local decisive games toward matches played without inflating AI win streak unless win
        this.stats.wins += 1;
      }
    }

    this.storage.saveStats(this.stats);

    this.history.unshift({
      mode,
      difficulty: mode === GAME_MODES.AI ? difficulty : null,
      outcome,
      summaryLabel,
      moveCount,
      timestamp: Date.now()
    });
    this.history = this.storage.saveHistory(this.history);

    const newlyUnlocked = this.#evaluateAchievements();
    return {
      stats: this.getStats(),
      newlyUnlocked
    };
  }

  #evaluateAchievements() {
    const metrics = this.#getMetrics();
    const newlyUnlocked = [];
    const now = Date.now();

    for (const def of ACHIEVEMENTS) {
      if (this.achievementsState.unlocked[def.id]) continue;
      const value = metrics[def.metric] || 0;
      if (value >= def.target) {
        this.achievementsState.unlocked[def.id] = now;
        newlyUnlocked.push({ ...def, unlockedAt: now });
      }
    }

    if (newlyUnlocked.length > 0) {
      this.storage.saveAchievements(this.achievementsState);
    }

    return newlyUnlocked;
  }

  resetAll() {
    this.stats = this.storage.resetStats();
    this.achievementsState = { unlocked: {} };
    this.history = [];
    return this.getStats();
  }
}
