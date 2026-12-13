export const PLAYERS = Object.freeze({
  X: 'X',
  O: 'O'
});

export const GAME_MODES = Object.freeze({
  AI: 'ai',
  LOCAL: 'local'
});

export const DIFFICULTIES = Object.freeze({
  EASY: 'easy',
  MEDIUM: 'medium',
  IMPOSSIBLE: 'impossible'
});

export const GAME_STATUS = Object.freeze({
  IDLE: 'idle',
  PLAYING: 'playing',
  WON: 'won',
  DRAW: 'draw'
});

export const WIN_LINES = Object.freeze([
  [0, 1, 2], // Top row
  [3, 4, 5], // Middle row
  [6, 7, 8], // Bottom row
  [0, 3, 6], // Left column
  [1, 4, 7], // Middle column
  [2, 5, 8], // Right column
  [0, 4, 8], // Main diagonal
  [2, 4, 6]  // Anti-diagonal
]);

export const STRATEGIC_ORDER = Object.freeze([4, 0, 2, 6, 8, 1, 3, 5, 7]);

export const THEME = Object.freeze({
  bgDeep: 0x0b0d11,
  bgNavy: 0x12161d,
  surface: 0x161b24,
  surfaceLight: 0x1e2532,
  borderGlow: 0x262d3b,
  cyan: 0x2dd4bf,       // X mark: Signal Teal
  cyanSoft: 0x14b8a6,
  purple: 0xf59e0b,     // O mark: Warm Amber
  purpleBright: 0xf59e0b,
  gold: 0xfbbf24,
  emerald: 0x34d399,
  rose: 0xf87171,
  textPrimary: 0xf3f5f8,
  textMuted: 0x6e788a
});

export const ACHIEVEMENTS = Object.freeze([
  {
    id: 'first_victory',
    title: 'First Victory',
    description: 'Win your very first match in the Arena.',
    icon: 'trophy',
    target: 1,
    metric: 'wins'
  },
  {
    id: 'five_wins',
    title: 'Five Wins',
    description: 'Claim victory in 5 matches.',
    icon: 'award',
    target: 5,
    metric: 'wins'
  },
  {
    id: 'ten_matches',
    title: 'Ten Matches',
    description: 'Complete 10 total matches across any mode.',
    icon: 'swords',
    target: 10,
    metric: 'totalMatches'
  },
  {
    id: 'winning_streak',
    title: 'Winning Streak',
    description: 'Achieve a streak of 3 consecutive wins.',
    icon: 'flame',
    target: 3,
    metric: 'bestStreak'
  },
  {
    id: 'impossible_champion',
    title: 'Impossible Champion',
    description: 'Prove your mastery: win or hold the Impossible AI to 3 consecutive draws, or defeat it.',
    // Wait: Minimax Impossible AI is mathematically unbeatable! Let's make sure the achievement is actually achievable or clearly reflects defeating Impossible if user manages (impossible mathematically) OR wait: prompt lists "Impossible Champion" under Achievements! Let's check how a player can earn "Impossible Champion" legitimately if Impossible AI is unbeatable!
    // Actually: if Impossible AI is unbeatable, nobody could ever unlock "win against Impossible". Let's make it unlock if you defeat Impossible AI OR hold Impossible AI to a draw 3 times (or earn a draw on Impossible? Wait: let's check both: holding Impossible to a draw 3 times OR winning against Impossible!). That way it is genuinely achievable AND rewards mastering optimal Tic Tac Toe play against an unbeatable Minimax AI!
    icon: 'crown',
    target: 3,
    metric: 'impossibleMastery'
  }
]);

export const DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 0.8,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  reducedMotion: false,
  playerName: 'Commander',
  lastMode: GAME_MODES.AI,
  lastDifficulty: DIFFICULTIES.MEDIUM,
  lastPlayerSymbol: PLAYERS.X,
  lastLocalNames: {
    X: 'Player X',
    O: 'Player O'
  }
});

export const STORAGE_KEYS = Object.freeze({
  STATS: 'ttt_ua_stats_v1',
  SETTINGS: 'ttt_ua_settings_v1',
  ACHIEVEMENTS: 'ttt_ua_achievements_v1',
  HISTORY: 'ttt_ua_history_v1'
});
