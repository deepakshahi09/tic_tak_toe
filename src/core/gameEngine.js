import { GAME_MODES, GAME_STATUS, PLAYERS, WIN_LINES } from '../config/constants.js';

/**
 * Pure, framework-agnostic Tic Tac Toe game engine.
 * Handles board state, move validation, win/draw detection, turn switching, and round tracking.
 */
export class GameEngine {
  constructor(config = {}) {
    this.mode = config.mode || GAME_MODES.AI;
    this.startingPlayer = config.startingPlayer || PLAYERS.X;
    this.playerNames = {
      [PLAYERS.X]: config.playerXName || 'Player X',
      [PLAYERS.O]: config.playerOName || 'Player O'
    };
    this.scores = {
      [PLAYERS.X]: 0,
      [PLAYERS.O]: 0,
      draws: 0
    };
    this.round = 1;
    this.matchHistory = [];
    this.resetBoard(this.startingPlayer);
  }

  /**
   * Resets the 3x3 board for a new round while keeping session scores.
   * @param {'X'|'O'} [nextStarter]
   */
  resetBoard(nextStarter = this.startingPlayer) {
    this.board = Array(9).fill(null);
    this.currentTurn = nextStarter;
    this.status = GAME_STATUS.PLAYING;
    this.winner = null;
    this.winningLine = null;
    this.moves = [];
    return this.getSnapshot();
  }

  /**
   * Resets the entire match session (board, scores, round counter, history).
   * @param {Object} [config]
   */
  resetMatch(config = {}) {
    if (config.mode) this.mode = config.mode;
    if (config.startingPlayer) this.startingPlayer = config.startingPlayer;
    if (config.playerXName) this.playerNames[PLAYERS.X] = config.playerXName;
    if (config.playerOName) this.playerNames[PLAYERS.O] = config.playerOName;

    this.scores = {
      [PLAYERS.X]: 0,
      [PLAYERS.O]: 0,
      draws: 0
    };
    this.round = 1;
    this.matchHistory = [];
    return this.resetBoard(this.startingPlayer);
  }

  /**
   * Checks whether a given cell index is valid and empty while game is active.
   * @param {number} index
   * @returns {boolean}
   */
  isValidMove(index) {
    if (this.status !== GAME_STATUS.PLAYING) return false;
    if (!Number.isInteger(index) || index < 0 || index > 8) return false;
    return this.board[index] === null;
  }

  /**
   * Returns all available cell indices (0-8).
   * @param {(string|null)[]} [board]
   * @returns {number[]}
   */
  static getAvailableMoves(board) {
    const available = [];
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) available.push(i);
    }
    return available;
  }

  /**
   * Evaluates a board array for a winner or draw without mutating state.
   * @param {(string|null)[]} board
   * @returns {{ winner: ('X'|'O'|null), line: (number[]|null), isDraw: boolean, isTerminal: boolean }}
   */
  static evaluateBoard(board) {
    for (let i = 0; i < WIN_LINES.length; i++) {
      const [a, b, c] = WIN_LINES[i];
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return {
          winner: board[a],
          line: [a, b, c],
          isDraw: false,
          isTerminal: true
        };
      }
    }

    const isDraw = board.every((cell) => cell !== null);
    return {
      winner: null,
      line: null,
      isDraw,
      isTerminal: isDraw
    };
  }

  /**
   * Applies a move for the current player at cell index 0..8.
   * @param {number} index
   * @returns {{ ok: boolean, reason?: string, move?: Object, snapshot: Object }}
   */
  makeMove(index) {
    if (this.status !== GAME_STATUS.PLAYING) {
      return {
        ok: false,
        reason: 'MATCH_ENDED',
        snapshot: this.getSnapshot()
      };
    }

    if (!Number.isInteger(index) || index < 0 || index > 8) {
      return {
        ok: false,
        reason: 'OUT_OF_BOUNDS',
        snapshot: this.getSnapshot()
      };
    }

    if (this.board[index] !== null) {
      return {
        ok: false,
        reason: 'CELL_OCCUPIED',
        snapshot: this.getSnapshot()
      };
    }

    const player = this.currentTurn;
    this.board[index] = player;

    const moveRecord = {
      moveNumber: this.moves.length + 1,
      player,
      index,
      row: Math.floor(index / 3) + 1,
      col: (index % 3) + 1
    };
    this.moves.push(moveRecord);

    const evaluation = GameEngine.evaluateBoard(this.board);
    if (evaluation.winner) {
      this.status = GAME_STATUS.WON;
      this.winner = evaluation.winner;
      this.winningLine = evaluation.line;
      this.scores[evaluation.winner] += 1;
      this.matchHistory.unshift({
        round: this.round,
        winner: evaluation.winner,
        winnerName: this.playerNames[evaluation.winner],
        isDraw: false,
        moveCount: this.moves.length,
        timestamp: Date.now()
      });
    } else if (evaluation.isDraw) {
      this.status = GAME_STATUS.DRAW;
      this.winner = null;
      this.winningLine = null;
      this.scores.draws += 1;
      this.matchHistory.unshift({
        round: this.round,
        winner: null,
        winnerName: 'Draw',
        isDraw: true,
        moveCount: this.moves.length,
        timestamp: Date.now()
      });
    } else {
      this.currentTurn = player === PLAYERS.X ? PLAYERS.O : PLAYERS.X;
    }

    return {
      ok: true,
      move: moveRecord,
      snapshot: this.getSnapshot()
    };
  }

  /**
   * Starts the next round, alternating who goes first for fairness.
   */
  nextRound() {
    this.round += 1;
    const starter = this.round % 2 === 1 ? this.startingPlayer : GameEngine.getOpponent(this.startingPlayer);
    return this.resetBoard(starter);
  }

  /**
   * Returns the opposing player symbol.
   * @param {'X'|'O'} player
   * @returns {'X'|'O'}
   */
  static getOpponent(player) {
    return player === PLAYERS.X ? PLAYERS.O : PLAYERS.X;
  }

  /**
   * Returns an immutable-style snapshot of the current engine state.
   */
  getSnapshot() {
    return {
      mode: this.mode,
      board: [...this.board],
      currentTurn: this.currentTurn,
      status: this.status,
      winner: this.winner,
      winningLine: this.winningLine ? [...this.winningLine] : null,
      moves: [...this.moves],
      scores: { ...this.scores },
      round: this.round,
      playerNames: { ...this.playerNames },
      matchHistory: [...this.matchHistory]
    };
  }
}
