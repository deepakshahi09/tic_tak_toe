import { DIFFICULTIES, PLAYERS } from '../../config/constants.js';
import { escapeHtml } from '../../utils/escapeHtml.js';

export function renderAISetupModal({ difficulty, symbol }) {
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-ai">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-ai">
            <i data-lucide="bot"></i>
            <span>Play against AI</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="field-group">
            <label class="field-label">Choose your mark</label>
            <div class="segmented" role="group" aria-label="Choose Mark">
              <button type="button" class="segmented-btn ${symbol === PLAYERS.X ? 'active' : ''}" data-setup-symbol="X">
                Play as X (first)
              </button>
              <button type="button" class="segmented-btn ${symbol === PLAYERS.O ? 'active' : ''}" data-setup-symbol="O">
                Play as O (second)
              </button>
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">AI difficulty</label>
            <div class="segmented" role="group" aria-label="AI Difficulty">
              <button type="button" class="segmented-btn ${difficulty === DIFFICULTIES.EASY ? 'active' : ''}" data-setup-diff="${DIFFICULTIES.EASY}">
                Easy
              </button>
              <button type="button" class="segmented-btn ${difficulty === DIFFICULTIES.MEDIUM ? 'active' : ''}" data-setup-diff="${DIFFICULTIES.MEDIUM}">
                Medium
              </button>
              <button type="button" class="segmented-btn ${difficulty === DIFFICULTIES.IMPOSSIBLE ? 'active' : ''}" data-setup-diff="${DIFFICULTIES.IMPOSSIBLE}">
                Impossible
              </button>
            </div>
          </div>

          <div class="diff-row" style="color: var(--text-secondary);">
            <span id="ai-diff-desc">${getDifficultyDescription(difficulty)}</span>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
          <button type="button" class="btn btn-primary" data-action="start-ai-match">
            <i data-lucide="play"></i>
            <span>Start match</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function getDifficultyDescription(diff) {
  if (diff === DIFFICULTIES.EASY) {
    return 'Easy: Exploratory moves without threat lookahead.';
  }
  if (diff === DIFFICULTIES.IMPOSSIBLE) {
    return 'Impossible: Optimal Minimax engine with alpha-beta pruning.';
  }
  return 'Medium: Detects immediate wins, blocks threats, and prioritizes key cells.';
}

export function renderLocalSetupModal({ playerXName, playerOName }) {
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-local">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-local">
            <i data-lucide="users"></i>
            <span>Local multiplayer</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="field-group">
            <label class="field-label" for="input-local-x">Player X name</label>
            <input id="input-local-x" class="text-input" type="text" maxlength="18" value="${escapeHtml(playerXName)}" placeholder="Player X" />
          </div>

          <div class="field-group">
            <label class="field-label" for="input-local-o">Player O name</label>
            <input id="input-local-o" class="text-input" type="text" maxlength="18" value="${escapeHtml(playerOName)}" placeholder="Player O" />
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
          <button type="button" class="btn btn-primary" data-action="start-local-match">
            <i data-lucide="swords"></i>
            <span>Start duel</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderResultModal({ snapshot, humanSymbol, isAI }) {
  const isDraw = snapshot.status === 'draw';
  let variant = 'draw';
  let icon = 'swords';
  let headline = 'Round drawn';
  let subline = `Round ${snapshot.round} finished in ${snapshot.moves.length} moves with no winner.`;

  if (!isDraw && snapshot.winner) {
    const winnerName = escapeHtml(snapshot.playerNames[snapshot.winner]);
    if (isAI) {
      if (snapshot.winner === humanSymbol) {
        variant = 'win';
        icon = 'trophy';
        headline = 'You win';
        subline = `${winnerName} won round ${snapshot.round} in ${snapshot.moves.length} moves.`;
      } else {
        variant = 'lose';
        icon = 'shield-alert';
        headline = `${winnerName} wins`;
        subline = `Round ${snapshot.round} concluded in ${snapshot.moves.length} moves.`;
      }
    } else {
      variant = 'win';
      icon = 'trophy';
      headline = `${winnerName} wins`;
      subline = `Player ${snapshot.winner} won round ${snapshot.round} in ${snapshot.moves.length} moves.`;
    }
  }

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" style="max-width: 440px;" role="dialog" aria-modal="true" aria-labelledby="modal-title-result">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-result">
            <i data-lucide="${icon}"></i>
            <span>Round ${snapshot.round} result</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="result-hero">
            <div class="result-badge-icon ${variant}">
              <i data-lucide="${icon}" style="width: 24px; height: 24px;"></i>
            </div>
            <h3 style="font-size: 1.25rem; font-weight: 600;">${headline}</h3>
            <p style="font-size: 0.875rem; color: var(--text-secondary);">${subline}</p>
          </div>

          <div class="stats-grid">
            <div class="stat-box" style="text-align: center;">
              <span class="stat-label">${escapeHtml(snapshot.playerNames.X)} (X)</span>
              <span class="stat-num" style="color: var(--mark-x);">${snapshot.scores.X}</span>
            </div>
            <div class="stat-box" style="text-align: center;">
              <span class="stat-label">Draws</span>
              <span class="stat-num">${snapshot.scores.draws}</span>
            </div>
            <div class="stat-box" style="text-align: center;">
              <span class="stat-label">${escapeHtml(snapshot.playerNames.O)} (O)</span>
              <span class="stat-num" style="color: var(--mark-o);">${snapshot.scores.O}</span>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="justify-content: space-between;">
          <button type="button" class="btn btn-ghost" data-action="go-home">Menu</button>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn btn-secondary" data-action="restart-match">Restart</button>
            <button type="button" class="btn btn-primary" data-action="next-round">
              <i data-lucide="play"></i>
              <span>Next round</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderStatsModal({ stats, playerName, confirmReset = false }) {
  const easy = stats.byDifficulty.easy;
  const med = stats.byDifficulty.medium;
  const imp = stats.byDifficulty.impossible;

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-stats">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-stats">
            <i data-lucide="bar-chart-3"></i>
            <span>${escapeHtml(playerName)} · Statistics</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="stats-grid">
            <div class="stat-box">
              <span class="stat-label">Matches</span>
              <span class="stat-num">${stats.totalMatches}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Wins</span>
              <span class="stat-num" style="color: var(--mark-x);">${stats.wins}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Losses</span>
              <span class="stat-num" style="color: var(--status-danger);">${stats.losses}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Draws</span>
              <span class="stat-num">${stats.draws}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Win rate</span>
              <span class="stat-num" style="color: var(--status-success);">${stats.winRate}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Best streak</span>
              <span class="stat-num">${stats.bestStreak} <span style="font-size: 0.75rem; font-weight: 400; color: var(--text-muted);">(now ${stats.currentStreak})</span></span>
            </div>
          </div>

          <div class="field-group">
            <span class="field-label">Performance by AI difficulty</span>
            <div class="diff-breakdown">
              <div class="diff-row">
                <span style="font-weight: 500;">Easy AI</span>
                <span class="tabular-nums" style="color: var(--text-secondary);">${easy.wins}W · ${easy.losses}L · ${easy.draws}D (${easy.played})</span>
              </div>
              <div class="diff-row">
                <span style="font-weight: 500;">Medium AI</span>
                <span class="tabular-nums" style="color: var(--text-secondary);">${med.wins}W · ${med.losses}L · ${med.draws}D (${med.played})</span>
              </div>
              <div class="diff-row">
                <span style="font-weight: 500;">Impossible AI</span>
                <span class="tabular-nums" style="color: var(--text-secondary);">${imp.wins}W · ${imp.losses}L · ${imp.draws}D (${imp.played})</span>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="justify-content: space-between;">
          ${
            confirmReset
              ? `<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <span style="font-size: 0.8125rem; color: var(--status-danger);">Reset all stats?</span>
                  <button type="button" class="btn btn-danger btn-sm" data-action="confirm-reset-stats">Confirm</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-reset-stats">Cancel</button>
                </div>`
              : `<button type="button" class="btn btn-danger btn-sm" data-action="ask-reset-stats">
                  <i data-lucide="trash-2"></i>
                  <span>Reset statistics</span>
                </button>`
          }
          <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
        </div>
      </div>
    </div>
  `;
}

export function renderAchievementsModal({ achievements }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-ach">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-ach">
            <i data-lucide="trophy"></i>
            <span>Achievements (${unlockedCount}/${achievements.length})</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="achievement-list">
            ${achievements
              .map(
                (ach) => `
              <div class="achievement-card ${ach.unlocked ? 'unlocked' : ''}">
                <div class="achievement-icon">
                  <i data-lucide="${escapeHtml(ach.icon)}"></i>
                </div>
                <div class="achievement-info">
                  <div class="achievement-title">
                    <span>${escapeHtml(ach.title)}</span>
                    ${
                      ach.unlocked
                        ? `<span class="tag tag-success"><i data-lucide="check" style="width: 12px; height: 12px;"></i> Unlocked</span>`
                        : `<span class="tabular-nums" style="font-size: 0.75rem; font-weight: 400; color: var(--text-muted);">${ach.progress}/${ach.target}</span>`
                    }
                  </div>
                  <div class="achievement-desc">${escapeHtml(ach.description)}</div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width: ${ach.percent}%;"></div>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
        </div>
      </div>
    </div>
  `;
}

export function renderSettingsModal({ settings }) {
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-settings">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-settings">
            <i data-lucide="settings"></i>
            <span>Settings & profile</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="field-group">
            <label class="field-label" for="input-player-name">Player name</label>
            <input id="input-player-name" class="text-input" type="text" maxlength="18" value="${escapeHtml(settings.playerName)}" placeholder="Commander" />
          </div>

          <div class="field-group">
            <label class="field-label" for="slider-master">
              <span>Master volume</span>
              <span id="val-master" class="tabular-nums">${Math.round(settings.masterVolume * 100)}%</span>
            </label>
            <input id="slider-master" class="range-slider" type="range" min="0" max="100" value="${Math.round(settings.masterVolume * 100)}" />
          </div>

          <div class="field-group">
            <label class="field-label" for="slider-music">
              <span>Music volume</span>
              <span id="val-music" class="tabular-nums">${Math.round(settings.musicVolume * 100)}%</span>
            </label>
            <input id="slider-music" class="range-slider" type="range" min="0" max="100" value="${Math.round(settings.musicVolume * 100)}" />
          </div>

          <div class="field-group">
            <label class="field-label" for="slider-sfx">
              <span>Sound effects volume</span>
              <span id="val-sfx" class="tabular-nums">${Math.round(settings.sfxVolume * 100)}%</span>
            </label>
            <input id="slider-sfx" class="range-slider" type="range" min="0" max="100" value="${Math.round(settings.sfxVolume * 100)}" />
          </div>

          <div class="toggle-row">
            <div>
              <div style="font-weight: 500; font-size: 0.875rem;">Mute all audio</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Silence background music and sound effects</div>
            </div>
            <button type="button" class="toggle-switch ${settings.muted ? 'on' : ''}" data-action="settings-toggle-mute" aria-pressed="${settings.muted}"></button>
          </div>

          <div class="toggle-row">
            <div>
              <div style="font-weight: 500; font-size: 0.875rem;">Reduced motion</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Disable board draw animations and transitions</div>
            </div>
            <button type="button" class="toggle-switch ${settings.reducedMotion ? 'on' : ''}" data-action="settings-toggle-motion" aria-pressed="${settings.reducedMotion}"></button>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-primary" data-action="close-modal">Done</button>
        </div>
      </div>
    </div>
  `;
}

export function renderHowToPlayModal() {
  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-howto">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-howto">
            <i data-lucide="help-circle"></i>
            <span>How to play</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body" style="font-size: 0.875rem; line-height: 1.55; color: var(--text-secondary);">
          <div class="stat-box">
            <span style="font-weight: 600; color: var(--text-primary);">Objective</span>
            <span>Place three of your marks (X or O) in a horizontal, vertical, or diagonal line before your opponent.</span>
          </div>

          <div class="stat-box">
            <span style="font-weight: 600; color: var(--text-primary);">AI difficulty tiers</span>
            <span><strong>Easy:</strong> Random valid moves. <strong>Medium:</strong> Wins and blocks threats. <strong>Impossible:</strong> Optimal Minimax engine — holding it to 3 draws earns Impossible Champion.</span>
          </div>

          <div class="stat-box">
            <span style="font-weight: 600; color: var(--text-primary);">Controls</span>
            <span>Click or tap any open cell, use <strong>Arrow keys / WASD</strong> + <strong>Enter</strong>, or press <strong>1–9</strong>. Press <strong>R</strong> to restart a match.</span>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
        </div>
      </div>
    </div>
  `;
}

export function renderHistoryModal({ sessionHistory, globalHistory }) {
  const list = sessionHistory.length > 0 ? sessionHistory : globalHistory;
  const heading = sessionHistory.length > 0 ? 'Session rounds' : 'Recent matches';

  return `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title-history">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title-history">
            <i data-lucide="history"></i>
            <span>${heading}</span>
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" data-action="close-modal" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          ${
            list.length === 0
              ? `<p style="color: var(--text-muted); text-align: center; padding: 24px 0;">No completed rounds yet.</p>`
              : `<div class="history-list">
                  ${list
                    .slice(0, 15)
                    .map((item) => {
                      const label = item.summaryLabel || (item.isDraw ? `Round ${item.round}: Draw` : `Round ${item.round}: ${item.winnerName} won`);
                      const badge = item.isDraw || item.outcome === 'draw' ? 'Draw' : item.outcome === 'loss' ? 'Loss' : 'Win';
                      const tagClass = badge === 'Win' ? 'tag-x' : badge === 'Loss' ? 'tag-o' : '';
                      return `
                        <div class="history-item">
                          <div>
                            <div style="font-weight: 500;">${escapeHtml(label)}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">${item.moveCount || 0} moves</div>
                          </div>
                          <span class="tag ${tagClass}">${badge}</span>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
        </div>
      </div>
    </div>
  `;
}
