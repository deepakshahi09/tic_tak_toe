import { DIFFICULTIES, STRATEGIC_ORDER, WIN_LINES } from '../config/constants.js';
import { GameEngine } from '../core/gameEngine.js';
import { findBestMove } from './minimax.js';

/**
 * Finds an immediate winning cell index for `player`, or null if none exists.
 * @param {(string|null)[]} board
 * @param {'X'|'O'} player
 * @returns {number|null}
 */
export function findImmediateWinningMove(board, player) {
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    const line = [board[a], board[b], board[c]];
    const playerCount = line.filter((cell) => cell === player).length;
    const emptyCount = line.filter((cell) => cell === null).length;

    if (playerCount === 2 && emptyCount === 1) {
      if (board[a] === null) return a;
      if (board[b] === null) return b;
      if (board[c] === null) return c;
    }
  }
  return null;
}

/**
 * Selects a move for the AI based on the requested difficulty level.
 * Never selects an occupied cell and returns -1 if no moves are available.
 *
 * @param {(string|null)[]} board
 * @param {'X'|'O'} aiPlayer
 * @param {'easy'|'medium'|'impossible'} difficulty
 * @returns {number}
 */
export function chooseAIMove(board, aiPlayer, difficulty = DIFFICULTIES.MEDIUM) {
  const evaluation = GameEngine.evaluateBoard(board);
  if (evaluation.isTerminal) {
    return -1;
  }

  const available = GameEngine.getAvailableMoves(board);
  if (available.length === 0) {
    return -1;
  }

  switch (difficulty) {
    case DIFFICULTIES.EASY: {
      const randomIndex = Math.floor(Math.random() * available.length);
      return available[randomIndex];
    }

    case DIFFICULTIES.MEDIUM: {
      // 1. Take immediate winning move if available
      const winMove = findImmediateWinningMove(board, aiPlayer);
      if (winMove !== null) return winMove;

      // 2. Block opponent's immediate winning move
      const opponent = GameEngine.getOpponent(aiPlayer);
      const blockMove = findImmediateWinningMove(board, opponent);
      if (blockMove !== null) return blockMove;

      // 3. Prefer strategic positions (center first, then corners, then edges)
      if (board[4] === null) return 4;

      const corners = [0, 2, 6, 8].filter((idx) => board[idx] === null);
      if (corners.length > 0) {
        return corners[Math.floor(Math.random() * corners.length)];
      }

      for (let i = 0; i < STRATEGIC_ORDER.length; i++) {
        const idx = STRATEGIC_ORDER[i];
        if (board[idx] === null) return idx;
      }
      return available[0];
    }

    case DIFFICULTIES.IMPOSSIBLE:
    default:
      return findBestMove(board, aiPlayer, { randomizeTies: true });
  }
}
