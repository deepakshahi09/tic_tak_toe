import { GAME_MODES, GAME_STATUS, PLAYERS } from '../../config/constants.js';
import { escapeHtml } from '../../utils/escapeHtml.js';

export function renderHudView({ snapshot, difficulty, aiThinking, isMuted }) {
  const isXActive = snapshot.status === GAME_STATUS.PLAYING && snapshot.currentTurn === PLAYERS.X;
  const isOActive = snapshot.status === GAME_STATUS.PLAYING && snapshot.currentTurn === PLAYERS.O;
  const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);

  const modeBadge =
    snapshot.mode === GAME_MODES.AI
      ? `VS AI · ${escapeHtml(diffLabel)}`
      : 'Local duel';

  let turnMarkup = '';
  if (snapshot.status === GAME_STATUS.PLAYING) {
    if (aiThinking) {
      turnMarkup = `
        <span class="turn-dot" style="background: var(--mark-o);"></span>
        <span>${escapeHtml(snapshot.playerNames[snapshot.currentTurn])} thinking…</span>
      `;
    } else {
      const turnColor = snapshot.currentTurn === PLAYERS.X ? 'var(--mark-x)' : 'var(--mark-o)';
      const name = escapeHtml(snapshot.playerNames[snapshot.currentTurn]);
      turnMarkup = `
        <span class="turn-dot" style="background: ${turnColor};"></span>
        <span>${name}'s turn (${snapshot.currentTurn})</span>
      `;
    }
  } else if (snapshot.status === GAME_STATUS.WON) {
    const winColor = snapshot.winner === PLAYERS.X ? 'var(--mark-x)' : 'var(--mark-o)';
    turnMarkup = `
      <span class="turn-dot" style="background: ${winColor};"></span>
      <span>${escapeHtml(snapshot.playerNames[snapshot.winner])} wins round ${snapshot.round}</span>
    `;
  } else {
    turnMarkup = `
      <span class="turn-dot" style="background: var(--text-muted);"></span>
      <span>Round ${snapshot.round} ended in a draw</span>
    `;
  }

  return `
    <div class="arena-hud" id="arena-hud">
      <div class="hud-top">
        <div class="hud-nav">
          <button type="button" class="btn btn-ghost btn-sm" data-action="go-home">
            <i data-lucide="home"></i>
            <span>Menu</span>
          </button>

          <div class="hud-meta">
            <span class="tag">${modeBadge}</span>
            <span class="tag tabular-nums">Round ${snapshot.round}</span>
          </div>

          <div class="topbar-actions">
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              data-action="open-history"
              aria-label="Match history"
              title="Match history"
            >
              <i data-lucide="history"></i>
            </button>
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
        </div>

        <div class="scoreboard">
          <div class="score-card ${isXActive ? 'active-x' : ''}">
            <div class="score-player">
              <div class="symbol-badge x">X</div>
              <span class="score-name">${escapeHtml(snapshot.playerNames.X)}</span>
            </div>
            <span class="score-value" data-score="X">${snapshot.scores.X}</span>
          </div>

          <div class="score-draws">
            <span class="score-draws-label">Draws</span>
            <span class="score-draws-val" data-score="draws">${snapshot.scores.draws}</span>
          </div>

          <div class="score-card ${isOActive ? 'active-o' : ''}">
            <div class="score-player">
              <div class="symbol-badge o">O</div>
              <span class="score-name">${escapeHtml(snapshot.playerNames.O)}</span>
            </div>
            <span class="score-value" data-score="O">${snapshot.scores.O}</span>
          </div>
        </div>

        <div class="turn-banner" role="status">${turnMarkup}</div>
      </div>

      <div class="hud-bottom">
        <div class="hud-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-action="new-round">
            <i data-lucide="play"></i>
            <span>New round</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="restart-match">
            <i data-lucide="rotate-ccw"></i>
            <span>Restart match</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="switch-setup">
            <i data-lucide="swords"></i>
            <span>Change mode</span>
          </button>
        </div>
        <div class="keyboard-hint">
          Arrows / WASD or 1–9 to select cell · Enter to place · R to restart
        </div>
      </div>
    </div>
  `;
}
