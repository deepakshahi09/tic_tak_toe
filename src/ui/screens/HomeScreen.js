import { DIFFICULTIES, GAME_MODES } from '../../config/constants.js';
import { escapeHtml } from '../../utils/escapeHtml.js';

export function renderHomeScreen({ settings, stats, isMuted }) {
  const playerName = escapeHtml(settings.playerName || 'Commander');
  const initial = playerName.charAt(0).toUpperCase() || 'C';
  const lastDiff = settings.lastDifficulty || DIFFICULTIES.MEDIUM;
  const diffLabel = lastDiff.charAt(0).toUpperCase() + lastDiff.slice(1);
  const lastModeLabel =
    settings.lastMode === GAME_MODES.LOCAL
      ? 'Local duel'
      : `VS AI · ${diffLabel}`;

  return `
    <div class="home-screen" id="home-screen">
      <header class="home-topbar">
        <button type="button" class="profile-chip" data-action="open-stats" title="Player profile and statistics">
          <div class="profile-avatar">${escapeHtml(initial)}</div>
          <div class="profile-meta">
            <span class="profile-name">${playerName}</span>
            <span class="profile-sub tabular-nums">${stats.wins} wins · ${stats.winRate}% win rate · ${stats.currentStreak} streak</span>
          </div>
        </button>

        <div class="topbar-actions">
          <button
            type="button"
            class="btn btn-ghost btn-icon"
            data-action="toggle-mute"
            aria-label="${isMuted ? 'Unmute audio' : 'Mute audio'}"
            title="${isMuted ? 'Unmute audio' : 'Mute audio'}"
          >
            <i data-lucide="${isMuted ? 'volume-x' : 'volume-2'}"></i>
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-icon"
            data-action="open-settings"
            aria-label="Settings"
            title="Settings"
          >
            <i data-lucide="settings"></i>
          </button>
        </div>
      </header>

      <main class="home-stage">
        <section class="home-primary-col" aria-label="Game Setup and Play">
          <div class="brand-lockup">
            <div class="brand-row">
              <img class="brand-logo" src="./assets/images/logo.svg" alt="Tic Tac Toe: Ultimate Arena" />
              <span class="brand-kicker">3×3 Strategy · Ultimate Arena</span>
            </div>
            <h1 class="brand-title">Tic Tac Toe:<br />Ultimate Arena</h1>
            <p class="brand-subtitle">
              Play against an adaptive Minimax engine across three difficulty tiers, or challenge a rival locally.
            </p>
          </div>

          <div class="action-stack">
            <button type="button" class="btn btn-primary home-primary-cta" data-action="quick-play">
              <span style="display: inline-flex; align-items: center; gap: 8px;">
                <i data-lucide="play"></i>
                <span>Play now</span>
              </span>
              <span class="cta-meta">${escapeHtml(lastModeLabel)}</span>
            </button>

            <div class="home-mode-grid">
              <button type="button" class="btn btn-secondary" data-action="open-ai-setup">
                <i data-lucide="bot"></i>
                <span>Play against AI</span>
              </button>
              <button type="button" class="btn btn-secondary" data-action="open-local-setup">
                <i data-lucide="users"></i>
                <span>Local multiplayer</span>
              </button>
            </div>
          </div>

          <div class="difficulty-bar">
            <div class="difficulty-bar-label">
              <span>AI difficulty</span>
              <span class="difficulty-current">${escapeHtml(diffLabel)}</span>
            </div>
            <div class="segmented" role="group" aria-label="Select AI Difficulty">
              <button
                type="button"
                class="segmented-btn ${lastDiff === DIFFICULTIES.EASY ? 'active' : ''}"
                data-action="select-difficulty"
                data-difficulty="${DIFFICULTIES.EASY}"
              >
                Easy
              </button>
              <button
                type="button"
                class="segmented-btn ${lastDiff === DIFFICULTIES.MEDIUM ? 'active' : ''}"
                data-action="select-difficulty"
                data-difficulty="${DIFFICULTIES.MEDIUM}"
              >
                Medium
              </button>
              <button
                type="button"
                class="segmented-btn ${lastDiff === DIFFICULTIES.IMPOSSIBLE ? 'active' : ''}"
                data-action="select-difficulty"
                data-difficulty="${DIFFICULTIES.IMPOSSIBLE}"
              >
                Impossible
              </button>
            </div>
          </div>
        </section>

        <aside class="home-secondary-col surface-card" aria-label="Career Overview and Navigation">
          <div class="tactical-preview-header">
            <span class="tactical-preview-title">Arena overview</span>
            <span class="tactical-preview-sub">A1–C3</span>
          </div>

          <div class="mini-board-preview" aria-hidden="true">
            <div class="mini-cell mark-x win-cell"><span class="mini-cell-coord">A1</span>X</div>
            <div class="mini-cell mark-o"><span class="mini-cell-coord">B1</span>O</div>
            <div class="mini-cell"><span class="mini-cell-coord">C1</span></div>
            <div class="mini-cell mark-o"><span class="mini-cell-coord">A2</span>O</div>
            <div class="mini-cell mark-x win-cell"><span class="mini-cell-coord">B2</span>X</div>
            <div class="mini-cell"><span class="mini-cell-coord">C2</span></div>
            <div class="mini-cell"><span class="mini-cell-coord">A3</span></div>
            <div class="mini-cell"><span class="mini-cell-coord">B3</span></div>
            <div class="mini-cell mark-x win-cell"><span class="mini-cell-coord">C3</span>X</div>
          </div>

          <div class="quick-metrics">
            <div class="metric-item">
              <span class="metric-label">Matches</span>
              <span class="metric-value">${stats.totalMatches}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Win rate</span>
              <span class="metric-value">${stats.winRate}%</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Best streak</span>
              <span class="metric-value">${stats.bestStreak}</span>
            </div>
          </div>

          <nav class="home-nav-grid" aria-label="Secondary Menus">
            <button type="button" class="btn btn-ghost home-nav-btn" data-action="open-stats">
              <i data-lucide="bar-chart-3"></i>
              <span>Statistics</span>
            </button>
            <button type="button" class="btn btn-ghost home-nav-btn" data-action="open-achievements">
              <i data-lucide="trophy"></i>
              <span>Achievements</span>
            </button>
            <button type="button" class="btn btn-ghost home-nav-btn" data-action="open-how-to-play">
              <i data-lucide="help-circle"></i>
              <span>How to play</span>
            </button>
            <button type="button" class="btn btn-ghost home-nav-btn" data-action="open-settings">
              <i data-lucide="settings"></i>
              <span>Settings</span>
            </button>
          </nav>
        </aside>
      </main>

      <footer class="home-footer">
        <span>Keyboard: Arrows or 1–9 to select · Enter to place · R to restart</span>
        <span>Offline ready</span>
      </footer>
    </div>
  `;
}
