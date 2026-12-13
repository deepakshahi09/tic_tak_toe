import gsap from 'gsap';
import { DIFFICULTIES, GAME_MODES, GAME_STATUS, PLAYERS } from '../config/constants.js';
import { GameEngine } from '../core/gameEngine.js';
import { chooseAIMove } from '../ai/difficulty.js';
import { hydrateIcons } from '../utils/icons.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { renderHomeScreen } from './screens/HomeScreen.js';
import { renderHudView } from './screens/HudView.js';
import {
  getDifficultyDescription,
  renderAchievementsModal,
  renderAISetupModal,
  renderHistoryModal,
  renderHowToPlayModal,
  renderLocalSetupModal,
  renderResultModal,
  renderSettingsModal,
  renderStatsModal
} from './modals/ModalRenderers.js';

/**
 * Coordinates the DOM UI, GSAP transitions, Phaser ArenaScene, Audio, AI turn loop,
 * keyboard accessibility, and Progression/Platform integrations.
 */
export class UIController {
  constructor({
    uiRoot,
    toastContainer,
    announcer,
    phaserController,
    storage,
    progression,
    audio,
    platform
  }) {
    this.uiRoot = uiRoot;
    this.toastContainer = toastContainer;
    this.announcer = announcer;
    this.phaser = phaserController;
    this.storage = storage;
    this.progression = progression;
    this.audio = audio;
    this.platform = platform;

    this.settings = this.storage.loadSettings();
    this.screen = 'home'; // 'home' | 'arena'
    this.activeModal = null;
    this.confirmResetStats = false;

    // Match config
    this.mode = this.settings.lastMode || GAME_MODES.AI;
    this.difficulty = this.settings.lastDifficulty || DIFFICULTIES.MEDIUM;
    this.humanSymbol = this.settings.lastPlayerSymbol || PLAYERS.X;
    this.aiSetupDraft = {
      difficulty: this.difficulty,
      symbol: this.humanSymbol
    };
    this.localNamesDraft = {
      X: this.settings.lastLocalNames?.X || 'Player X',
      O: this.settings.lastLocalNames?.O || 'Player O'
    };

    this.engine = new GameEngine({
      mode: this.mode,
      startingPlayer: PLAYERS.X,
      playerXName: this.settings.playerName,
      playerOName: 'Nexus AI'
    });

    this.aiThinking = false;
    this.aiTimeoutId = null;
    this.aiTurnToken = 0;
    this.resultModalTimeoutId = null;
    this.keyboardCellIndex = 4;
    this.previousScores = { X: 0, O: 0, draws: 0 };

    this.screenLayer = document.createElement('div');
    this.screenLayer.style.cssText = 'width:100%;height:100%;pointer-events:none;';
    this.modalLayer = document.createElement('div');
    this.modalLayer.style.cssText = 'pointer-events:none;';
    this.uiRoot.append(this.screenLayer, this.modalLayer);

    this.#boundClick = this.#handleClick.bind(this);
    this.#boundInput = this.#handleInput.bind(this);
    this.#boundKeydown = this.#handleKeydown.bind(this);
    this.#boundUnlock = this.#handleFirstGesture.bind(this);
  }

  init() {
    this.#syncReducedMotion();

    this.uiRoot.addEventListener('click', this.#boundClick);
    this.uiRoot.addEventListener('input', this.#boundInput);
    window.addEventListener('keydown', this.#boundKeydown);
    window.addEventListener('pointerdown', this.#boundUnlock, { once: true });
    window.addEventListener('keydown', this.#boundUnlock, { once: true });

    this.platform.onMuteChange((platformMuted) => {
      this.audio.setPlatformMuted(platformMuted);
      this.renderScreen();
    });

    this.platform.onPauseChange((paused) => {
      if (paused) {
        this.audio.pauseAll();
        this.phaser.pause();
      } else {
        this.audio.resumeAll();
        this.phaser.resume();
        if (this.screen === 'arena' && !this.activeModal && this.engine.status === GAME_STATUS.PLAYING) {
          this.platform.gameplayStart();
        }
      }
    });

    this.renderScreen(true);
  }

  onPhaserReady() {
    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.setCellSelectHandler((index) => this.handlePlayerMove(index));
      arena.setReducedMotion(this.#isReducedMotion());
      arena.setVisible(this.screen === 'arena');
    }
    const bg = this.phaser.getBackgroundScene();
    if (bg) {
      bg.setReducedMotion(this.#isReducedMotion());
    }
  }

  #isReducedMotion() {
    const sysReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return Boolean(this.settings.reducedMotion || sysReduced);
  }

  #syncReducedMotion() {
    const reduced = this.#isReducedMotion();
    document.body.classList.toggle('reduced-motion', reduced);
    this.phaser.getArenaScene()?.setReducedMotion(reduced);
    this.phaser.getBackgroundScene()?.setReducedMotion(reduced);
  }

  #handleFirstGesture() {
    this.audio.unlockAndStartMusic();
  }

  renderScreen(animateEntrance = false) {
    if (this.screen === 'home') {
      const stats = this.progression.getStats();
      this.screenLayer.innerHTML = renderHomeScreen({
        settings: this.settings,
        stats,
        isMuted: this.audio.isMuted()
      });
      hydrateIcons(this.screenLayer);

      if (animateEntrance && !this.#isReducedMotion()) {
        const hero = this.screenLayer.querySelector('.home-stage');
        if (hero) {
          gsap.fromTo(hero, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' });
        }
      }
    } else {
      const snapshot = this.engine.getSnapshot();
      this.screenLayer.innerHTML = renderHudView({
        snapshot,
        difficulty: this.difficulty,
        aiThinking: this.aiThinking,
        isMuted: this.audio.isMuted()
      });
      hydrateIcons(this.screenLayer);
      this.#animateUpdatedScores(snapshot.scores);
    }
  }

  #animateUpdatedScores(scores) {
    if (this.#isReducedMotion()) {
      this.previousScores = { ...scores };
      return;
    }

    for (const key of ['X', 'O', 'draws']) {
      if (scores[key] !== this.previousScores[key]) {
        const el = this.screenLayer.querySelector(`[data-score="${key}"]`);
        if (el) {
          gsap.fromTo(el, { opacity: 0.4, y: -4 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' });
        }
      }
    }
    this.previousScores = { ...scores };
  }

  openModal(type) {
    this.activeModal = type;
    this.confirmResetStats = false;
    this.#updateArenaInteractivity();

    if (this.screen === 'arena') {
      this.platform.gameplayStop();
    }

    this.#renderModal(true);
  }

  closeModal() {
    if (!this.activeModal) return;
    this.activeModal = null;
    this.confirmResetStats = false;
    this.modalLayer.innerHTML = '';
    this.#updateArenaInteractivity();

    if (this.screen === 'arena' && this.engine.status === GAME_STATUS.PLAYING) {
      this.platform.gameplayStart();
    }
  }

  #renderModal(animate = false) {
    if (!this.activeModal) {
      this.modalLayer.innerHTML = '';
      return;
    }

    let html = '';
    switch (this.activeModal) {
      case 'ai-setup':
        html = renderAISetupModal(this.aiSetupDraft);
        break;
      case 'local-setup':
        html = renderLocalSetupModal({
          playerXName: this.localNamesDraft.X,
          playerOName: this.localNamesDraft.O
        });
        break;
      case 'result':
        html = renderResultModal({
          snapshot: this.engine.getSnapshot(),
          humanSymbol: this.humanSymbol,
          isAI: this.mode === GAME_MODES.AI
        });
        break;
      case 'stats':
        html = renderStatsModal({
          stats: this.progression.getStats(),
          playerName: this.settings.playerName,
          confirmReset: this.confirmResetStats
        });
        break;
      case 'achievements':
        html = renderAchievementsModal({
          achievements: this.progression.getAchievements()
        });
        break;
      case 'settings':
        html = renderSettingsModal({
          settings: this.settings
        });
        break;
      case 'how-to-play':
        html = renderHowToPlayModal();
        break;
      case 'history':
        html = renderHistoryModal({
          sessionHistory: this.engine.getSnapshot().matchHistory,
          globalHistory: this.progression.getHistory()
        });
        break;
      default:
        html = '';
    }

    this.modalLayer.innerHTML = html;
    hydrateIcons(this.modalLayer);

    if (animate && !this.#isReducedMotion()) {
      const card = this.modalLayer.querySelector('.modal-card');
      if (card) {
        gsap.fromTo(card, { opacity: 0, scale: 0.94, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power2.out' });
      }
    }
  }

  startMatch({ mode, difficulty, humanSymbol, localNames }) {
    this.#clearTimers();
    this.activeModal = null;
    this.modalLayer.innerHTML = '';

    this.mode = mode;
    if (difficulty) this.difficulty = difficulty;
    if (humanSymbol) this.humanSymbol = humanSymbol;
    if (localNames) {
      this.localNamesDraft = {
        X: (localNames.X || 'Player X').trim().slice(0, 18) || 'Player X',
        O: (localNames.O || 'Player O').trim().slice(0, 18) || 'Player O'
      };
    }

    this.settings = this.storage.saveSettings({
      ...this.settings,
      lastMode: this.mode,
      lastDifficulty: this.difficulty,
      lastPlayerSymbol: this.humanSymbol,
      lastLocalNames: { ...this.localNamesDraft }
    });

    const aiLabel = `Nexus AI (${this.difficulty.charAt(0).toUpperCase() + this.difficulty.slice(1)})`;
    const playerXName =
      this.mode === GAME_MODES.AI
        ? this.humanSymbol === PLAYERS.X
          ? this.settings.playerName
          : aiLabel
        : this.localNamesDraft.X;
    const playerOName =
      this.mode === GAME_MODES.AI
        ? this.humanSymbol === PLAYERS.O
          ? this.settings.playerName
          : aiLabel
        : this.localNamesDraft.O;

    this.engine.resetMatch({
      mode: this.mode,
      startingPlayer: PLAYERS.X,
      playerXName,
      playerOName
    });
    this.previousScores = { X: 0, O: 0, draws: 0 };

    const wasHome = this.screen !== 'arena';
    this.screen = 'arena';
    this.aiThinking = false;
    this.keyboardCellIndex = 4;

    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.setVisible(true);
      arena.resetBoard(this.engine.board);
      arena.setCurrentTurn(this.engine.currentTurn);
    }

    if (wasHome) {
      this.audio.play('transition');
    }

    this.platform.gameplayStart();
    this.renderScreen(true);
    this.#updateArenaInteractivity();
    this.#announce(`Match started. ${playerXName} versus ${playerOName}.`);
    this.#maybeTriggerAITurn();
  }

  goHome() {
    this.#clearTimers();
    this.aiThinking = false;
    this.activeModal = null;
    this.modalLayer.innerHTML = '';
    this.screen = 'home';

    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.setInteractive(false);
      arena.setVisible(false);
    }

    this.platform.gameplayStop();
    this.audio.play('transition');
    this.renderScreen(true);
  }

  restartMatch() {
    this.#clearTimers();
    this.activeModal = null;
    this.modalLayer.innerHTML = '';
    this.aiThinking = false;

    const snapshot = this.engine.resetMatch();
    this.previousScores = { ...snapshot.scores };

    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.resetBoard(snapshot.board);
      arena.setCurrentTurn(snapshot.currentTurn);
    }

    this.platform.gameplayStart();
    this.renderScreen();
    this.#updateArenaInteractivity();
    this.#announce('Match restarted.');
    this.#maybeTriggerAITurn();
  }

  startNextRound() {
    this.#clearTimers();
    this.activeModal = null;
    this.modalLayer.innerHTML = '';
    this.aiThinking = false;

    const snapshot = this.engine.nextRound();
    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.resetBoard(snapshot.board);
      arena.setCurrentTurn(snapshot.currentTurn);
    }

    this.platform.gameplayStart();
    this.renderScreen();
    this.#updateArenaInteractivity();
    this.#announce(`Round ${snapshot.round} started. ${snapshot.playerNames[snapshot.currentTurn]}'s turn.`);
    this.#maybeTriggerAITurn();
  }

  handlePlayerMove(index) {
    this.audio.unlockAndStartMusic();
    if (this.screen !== 'arena' || this.activeModal || this.aiThinking) return;
    if (this.engine.status !== GAME_STATUS.PLAYING) return;

    if (this.mode === GAME_MODES.AI && this.engine.currentTurn !== this.humanSymbol) {
      return;
    }

    this.#executeMove(index);
  }

  #executeMove(index) {
    const result = this.engine.makeMove(index);
    if (!result.ok) return;

    const { move, snapshot } = result;
    this.audio.play(move.player === PLAYERS.X ? 'moveX' : 'moveO');

    const arena = this.phaser.getArenaScene();
    if (arena) {
      arena.animateMove(move.index, move.player);
      arena.setCurrentTurn(snapshot.currentTurn);
    }

    this.#announce(`${snapshot.playerNames[move.player]} placed ${move.player} at row ${move.row}, column ${move.col}.`);

    if (snapshot.status === GAME_STATUS.WON || snapshot.status === GAME_STATUS.DRAW) {
      this.#handleRoundComplete(snapshot);
      return;
    }

    this.renderScreen();
    this.#updateArenaInteractivity();
    this.#maybeTriggerAITurn();
  }

  #maybeTriggerAITurn() {
    if (this.screen !== 'arena') return;
    if (this.mode !== GAME_MODES.AI) return;
    if (this.engine.status !== GAME_STATUS.PLAYING) return;

    const aiSymbol = GameEngine.getOpponent(this.humanSymbol);
    if (this.engine.currentTurn !== aiSymbol) return;

    this.aiThinking = true;
    this.#updateArenaInteractivity();
    this.renderScreen();

    const token = ++this.aiTurnToken;
    const delay = this.#isReducedMotion() ? 160 : 420 + Math.floor(Math.random() * 220);

    this.aiTimeoutId = window.setTimeout(() => {
      this.aiTimeoutId = null;
      if (token !== this.aiTurnToken || this.screen !== 'arena') return;

      this.aiThinking = false;
      const moveIndex = chooseAIMove(this.engine.board, aiSymbol, this.difficulty);
      if (moveIndex !== -1) {
        this.#executeMove(moveIndex);
      } else {
        this.renderScreen();
        this.#updateArenaInteractivity();
      }
    }, delay);
  }

  #handleRoundComplete(snapshot) {
    this.aiThinking = false;
    this.#updateArenaInteractivity();
    this.platform.gameplayStop();

    const isAI = this.mode === GAME_MODES.AI;
    let outcome = 'draw';
    let summaryLabel = `Round ${snapshot.round}: Draw`;

    if (snapshot.status === GAME_STATUS.WON) {
      const winnerName = snapshot.playerNames[snapshot.winner];
      summaryLabel = isAI
        ? `${winnerName} (${snapshot.winner}) vs ${this.difficulty.toUpperCase()}`
        : `${winnerName} (${snapshot.winner}) won`;

      if (isAI) {
        outcome = snapshot.winner === this.humanSymbol ? 'win' : 'loss';
      } else {
        outcome = 'win';
      }

      const arena = this.phaser.getArenaScene();
      const showConfetti = !isAI || outcome === 'win';
      if (arena) {
        arena.animateWin(snapshot.winningLine, snapshot.winner, showConfetti);
      }

      if (outcome === 'loss') {
        this.audio.play('lose');
        this.#announce(`${winnerName} wins Round ${snapshot.round}.`);
      } else {
        this.audio.play('win');
        this.#announce(`${winnerName} wins Round ${snapshot.round}!`);
      }
    } else {
      this.audio.play('draw');
      this.#announce(`Round ${snapshot.round} ended in a draw.`);
    }

    const { newlyUnlocked } = this.progression.recordMatch({
      mode: this.mode,
      difficulty: this.difficulty,
      outcome,
      summaryLabel,
      moveCount: snapshot.moves.length
    });

    if (newlyUnlocked.length > 0) {
      this.platform.happytime();
      newlyUnlocked.forEach((ach, idx) => {
        window.setTimeout(() => this.#showAchievementToast(ach), 220 + idx * 320);
      });
    }

    this.renderScreen();

    const modalDelay = this.#isReducedMotion() ? 220 : 720;
    this.resultModalTimeoutId = window.setTimeout(() => {
      this.resultModalTimeoutId = null;
      if (this.screen === 'arena') {
        this.openModal('result');
      }
    }, modalDelay);
  }

  #showAchievementToast(achievement) {
    this.audio.play('achievement');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <div class="toast-icon"><i data-lucide="trophy"></i></div>
      <div>
        <div class="toast-title">Achievement Unlocked</div>
        <div class="toast-sub">${escapeHtml(achievement.title)}</div>
      </div>
    `;
    this.toastContainer.appendChild(toast);
    hydrateIcons(toast);

    if (!this.#isReducedMotion()) {
      gsap.fromTo(toast, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.3, ease: 'power3.out' });
    }

    window.setTimeout(() => {
      if (!this.#isReducedMotion()) {
        gsap.to(toast, {
          opacity: 0,
          x: 24,
          duration: 0.25,
          onComplete: () => toast.remove()
        });
      } else {
        toast.remove();
      }
    }, 3800);
  }

  #updateArenaInteractivity() {
    const arena = this.phaser.getArenaScene();
    if (!arena) return;

    const canInteract =
      this.screen === 'arena' &&
      !this.activeModal &&
      !this.aiThinking &&
      this.engine.status === GAME_STATUS.PLAYING &&
      (this.mode === GAME_MODES.LOCAL || this.engine.currentTurn === this.humanSymbol);

    arena.setInteractive(canInteract);
  }

  #handleClick(event) {
    this.audio.unlockAndStartMusic();

    const target = event.target;
    if (!(target instanceof Element)) return;

    // Close modal when clicking directly on backdrop
    if (target.dataset?.modalBackdrop === 'true') {
      this.audio.play('click');
      this.closeModal();
      return;
    }

    // AI setup modal segmented controls
    const symbolBtn = target.closest('[data-setup-symbol]');
    if (symbolBtn) {
      this.audio.play('click');
      this.aiSetupDraft.symbol = symbolBtn.dataset.setupSymbol;
      this.#renderModal(false);
      return;
    }

    const diffSetupBtn = target.closest('[data-setup-diff]');
    if (diffSetupBtn) {
      this.audio.play('click');
      this.aiSetupDraft.difficulty = diffSetupBtn.dataset.setupDiff;
      this.#renderModal(false);
      const desc = this.modalLayer.querySelector('#ai-diff-desc');
      if (desc) desc.textContent = getDifficultyDescription(this.aiSetupDraft.difficulty);
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    this.audio.play('click');

    switch (action) {
      case 'quick-play':
        this.startMatch({
          mode: this.settings.lastMode || GAME_MODES.AI,
          difficulty: this.difficulty,
          humanSymbol: this.humanSymbol,
          localNames: this.localNamesDraft
        });
        break;

      case 'open-ai-setup':
        this.aiSetupDraft = {
          difficulty: this.difficulty,
          symbol: this.humanSymbol
        };
        this.openModal('ai-setup');
        break;

      case 'open-local-setup':
        this.openModal('local-setup');
        break;

      case 'select-difficulty': {
        const diff = actionEl.dataset.difficulty;
        if (diff && Object.values(DIFFICULTIES).includes(diff)) {
          this.difficulty = diff;
          this.aiSetupDraft.difficulty = diff;
          this.settings = this.storage.saveSettings({
            ...this.settings,
            lastMode: GAME_MODES.AI,
            lastDifficulty: diff
          });
          this.renderScreen();
        }
        break;
      }

      case 'start-ai-match':
        this.startMatch({
          mode: GAME_MODES.AI,
          difficulty: this.aiSetupDraft.difficulty,
          humanSymbol: this.aiSetupDraft.symbol
        });
        break;

      case 'start-local-match': {
        const inputX = this.modalLayer.querySelector('#input-local-x');
        const inputO = this.modalLayer.querySelector('#input-local-o');
        this.startMatch({
          mode: GAME_MODES.LOCAL,
          localNames: {
            X: inputX?.value || 'Player X',
            O: inputO?.value || 'Player O'
          }
        });
        break;
      }

      case 'open-stats':
        this.openModal('stats');
        break;

      case 'open-achievements':
        this.openModal('achievements');
        break;

      case 'open-how-to-play':
        this.openModal('how-to-play');
        break;

      case 'open-settings':
        this.openModal('settings');
        break;

      case 'open-history':
        this.openModal('history');
        break;

      case 'switch-setup':
        this.openModal(this.mode === GAME_MODES.AI ? 'ai-setup' : 'local-setup');
        break;

      case 'close-modal':
        this.closeModal();
        break;

      case 'go-home':
        this.goHome();
        break;

      case 'new-round':
      case 'next-round':
        this.startNextRound();
        break;

      case 'restart-match':
        this.restartMatch();
        break;

      case 'toggle-mute':
        this.settings = this.storage.saveSettings({
          ...this.settings,
          muted: !this.settings.muted
        });
        this.audio.setMuted(this.settings.muted);
        this.renderScreen();
        break;

      case 'settings-toggle-mute':
        this.settings = this.storage.saveSettings({
          ...this.settings,
          muted: !this.settings.muted
        });
        this.audio.setMuted(this.settings.muted);
        this.#renderModal(false);
        this.renderScreen();
        break;

      case 'settings-toggle-motion':
        this.settings = this.storage.saveSettings({
          ...this.settings,
          reducedMotion: !this.settings.reducedMotion
        });
        this.#syncReducedMotion();
        this.#renderModal(false);
        break;

      case 'ask-reset-stats':
        this.confirmResetStats = true;
        this.#renderModal(false);
        break;

      case 'cancel-reset-stats':
        this.confirmResetStats = false;
        this.#renderModal(false);
        break;

      case 'confirm-reset-stats':
        this.progression.resetAll();
        this.confirmResetStats = false;
        this.#renderModal(false);
        this.renderScreen();
        this.#announce('All statistics and achievements have been reset.');
        break;

      default:
        break;
    }
  }

  #handleInput(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;

    if (target.id === 'input-player-name') {
      const cleanName = target.value.trim().slice(0, 18) || 'Commander';
      this.settings = this.storage.saveSettings({
        ...this.settings,
        playerName: cleanName
      });
      this.renderScreen();
    } else if (target.id === 'slider-master') {
      const val = Number(target.value) / 100;
      this.settings = this.storage.saveSettings({ ...this.settings, masterVolume: val });
      this.audio.setMasterVolume(val);
      const label = this.modalLayer.querySelector('#val-master');
      if (label) label.textContent = `${target.value}%`;
    } else if (target.id === 'slider-music') {
      const val = Number(target.value) / 100;
      this.settings = this.storage.saveSettings({ ...this.settings, musicVolume: val });
      this.audio.setMusicVolume(val);
      const label = this.modalLayer.querySelector('#val-music');
      if (label) label.textContent = `${target.value}%`;
    } else if (target.id === 'slider-sfx') {
      const val = Number(target.value) / 100;
      this.settings = this.storage.saveSettings({ ...this.settings, sfxVolume: val });
      this.audio.setSfxVolume(val);
      const label = this.modalLayer.querySelector('#val-sfx');
      if (label) label.textContent = `${target.value}%`;
    }
  }

  #handleKeydown(event) {
    if (event.key === 'Escape' && this.activeModal) {
      event.preventDefault();
      this.closeModal();
      return;
    }

    // Do not intercept typing inside text inputs
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }

    if (this.screen !== 'arena' || this.activeModal) return;

    const arena = this.phaser.getArenaScene();
    const row = Math.floor(this.keyboardCellIndex / 3);
    const col = this.keyboardCellIndex % 3;

    switch (event.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        event.preventDefault();
        this.keyboardCellIndex = ((row + 2) % 3) * 3 + col;
        arena?.setKeyboardFocus(this.keyboardCellIndex);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        event.preventDefault();
        this.keyboardCellIndex = ((row + 1) % 3) * 3 + col;
        arena?.setKeyboardFocus(this.keyboardCellIndex);
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        event.preventDefault();
        this.keyboardCellIndex = row * 3 + ((col + 2) % 3);
        arena?.setKeyboardFocus(this.keyboardCellIndex);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        event.preventDefault();
        this.keyboardCellIndex = row * 3 + ((col + 1) % 3);
        arena?.setKeyboardFocus(this.keyboardCellIndex);
        break;
      case 'Enter':
      case ' ':
        if (document.activeElement === document.body) {
          event.preventDefault();
          this.handlePlayerMove(this.keyboardCellIndex);
        }
        break;
      case 'r':
      case 'R':
        event.preventDefault();
        this.restartMatch();
        break;
      case 'n':
      case 'N':
        if (this.engine.status !== GAME_STATUS.PLAYING) {
          event.preventDefault();
          this.startNextRound();
        }
        break;
      default:
        if (/^[1-9]$/.test(event.key)) {
          event.preventDefault();
          const idx = Number(event.key) - 1;
          this.keyboardCellIndex = idx;
          arena?.setKeyboardFocus(idx);
          this.handlePlayerMove(idx);
        }
        break;
    }
  }

  #clearTimers() {
    this.aiTurnToken += 1;
    if (this.aiTimeoutId !== null) {
      window.clearTimeout(this.aiTimeoutId);
      this.aiTimeoutId = null;
    }
    if (this.resultModalTimeoutId !== null) {
      window.clearTimeout(this.resultModalTimeoutId);
      this.resultModalTimeoutId = null;
    }
  }

  #announce(message) {
    if (this.announcer) {
      this.announcer.textContent = message;
    }
  }

  destroy() {
    this.#clearTimers();
    this.uiRoot.removeEventListener('click', this.#boundClick);
    this.uiRoot.removeEventListener('input', this.#boundInput);
    window.removeEventListener('keydown', this.#boundKeydown);
    window.removeEventListener('pointerdown', this.#boundUnlock);
    window.removeEventListener('keydown', this.#boundUnlock);
  }

  #boundClick;
  #boundInput;
  #boundKeydown;
  #boundUnlock;
}
