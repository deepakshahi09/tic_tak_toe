import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES, GAME_MODES, PLAYERS, STORAGE_KEYS } from '../src/config/constants.js';
import { StorageManager } from '../src/managers/StorageManager.js';
import { ProgressionManager } from '../src/managers/ProgressionManager.js';

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

describe('StorageManager & ProgressionManager', () => {
  let mockStorage;
  let storage;
  let progression;

  beforeEach(() => {
    mockStorage = createMockStorage();
    storage = new StorageManager(mockStorage);
    progression = new ProgressionManager(storage);
  });

  it('persists and reloads settings accurately', () => {
    storage.saveSettings({
      masterVolume: 0.4,
      musicVolume: 0.2,
      sfxVolume: 0.9,
      muted: true,
      reducedMotion: true,
      playerName: 'Nova',
      lastDifficulty: DIFFICULTIES.IMPOSSIBLE,
      lastPlayerSymbol: PLAYERS.O
    });

    const reloaded = new StorageManager(mockStorage).loadSettings();
    assert.equal(reloaded.masterVolume, 0.4);
    assert.equal(reloaded.musicVolume, 0.2);
    assert.equal(reloaded.sfxVolume, 0.9);
    assert.equal(reloaded.muted, true);
    assert.equal(reloaded.reducedMotion, true);
    assert.equal(reloaded.playerName, 'Nova');
    assert.equal(reloaded.lastDifficulty, DIFFICULTIES.IMPOSSIBLE);
    assert.equal(reloaded.lastPlayerSymbol, PLAYERS.O);
  });

  it('recovers safely from corrupted or invalid localStorage JSON', () => {
    const corruptStorage = createMockStorage({
      [STORAGE_KEYS.SETTINGS]: '{broken_json',
      [STORAGE_KEYS.STATS]: 'null',
      [STORAGE_KEYS.ACHIEVEMENTS]: '12345',
      [STORAGE_KEYS.HISTORY]: '{"not":"array"}'
    });

    const safeManager = new StorageManager(corruptStorage);
    const settings = safeManager.loadSettings();
    const stats = safeManager.loadStats();
    const achievements = safeManager.loadAchievements();
    const history = safeManager.loadHistory();

    assert.equal(settings.playerName, 'Commander');
    assert.equal(stats.totalMatches, 0);
    assert.equal(stats.byDifficulty.impossible.played, 0);
    assert.deepEqual(achievements.unlocked, {});
    assert.deepEqual(history, []);
  });

  it('tracks statistics, streaks, and unlocks achievements progressively', () => {
    const r1 = progression.recordMatch({
      mode: GAME_MODES.AI,
      difficulty: DIFFICULTIES.EASY,
      outcome: 'win',
      summaryLabel: 'Win 1',
      moveCount: 5
    });
    assert.ok(r1.newlyUnlocked.map((a) => a.id).includes('first_victory'));

    progression.recordMatch({
      mode: GAME_MODES.AI,
      difficulty: DIFFICULTIES.MEDIUM,
      outcome: 'win',
      summaryLabel: 'Win 2',
      moveCount: 7
    });
    const r3 = progression.recordMatch({
      mode: GAME_MODES.AI,
      difficulty: DIFFICULTIES.MEDIUM,
      outcome: 'win',
      summaryLabel: 'Win 3',
      moveCount: 5
    });
    assert.ok(r3.newlyUnlocked.map((a) => a.id).includes('winning_streak'));

    progression.recordMatch({ mode: GAME_MODES.AI, difficulty: DIFFICULTIES.EASY, outcome: 'win', summaryLabel: 'Win 4', moveCount: 5 });
    const r5 = progression.recordMatch({ mode: GAME_MODES.AI, difficulty: DIFFICULTIES.EASY, outcome: 'win', summaryLabel: 'Win 5', moveCount: 5 });
    assert.ok(r5.newlyUnlocked.map((a) => a.id).includes('five_wins'));

    progression.recordMatch({ mode: GAME_MODES.AI, difficulty: DIFFICULTIES.IMPOSSIBLE, outcome: 'draw', summaryLabel: 'Imp Draw 1', moveCount: 9 });
    progression.recordMatch({ mode: GAME_MODES.AI, difficulty: DIFFICULTIES.IMPOSSIBLE, outcome: 'draw', summaryLabel: 'Imp Draw 2', moveCount: 9 });
    const r8 = progression.recordMatch({ mode: GAME_MODES.AI, difficulty: DIFFICULTIES.IMPOSSIBLE, outcome: 'draw', summaryLabel: 'Imp Draw 3', moveCount: 9 });
    assert.ok(r8.newlyUnlocked.map((a) => a.id).includes('impossible_champion'));

    progression.recordMatch({ mode: GAME_MODES.LOCAL, outcome: 'win', summaryLabel: 'Local 1', moveCount: 6 });
    const r10 = progression.recordMatch({ mode: GAME_MODES.LOCAL, outcome: 'draw', summaryLabel: 'Local 2', moveCount: 9 });
    assert.ok(r10.newlyUnlocked.map((a) => a.id).includes('ten_matches'));

    const stats = progression.getStats();
    assert.equal(stats.totalMatches, 10);
    assert.equal(stats.wins, 6);
    assert.equal(stats.bestStreak, 5);
    assert.equal(stats.byDifficulty.impossible.draws, 3);

    progression.resetAll();
    const afterReset = progression.getStats();
    assert.equal(afterReset.totalMatches, 0);
    assert.equal(progression.getAchievements().every((a) => !a.unlocked), true);
  });
});
