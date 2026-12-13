import { PLAYERS, STRATEGIC_ORDER } from '../config/constants.js';
import { GameEngine } from '../core/gameEngine.js';

/**
 * Minimax algorithm with alpha-beta pruning and depth-adjusted scoring.
 * Pure function with zero rendering dependencies.
 */

function minimax(board, depth, isMaximizing, aiPlayer, humanPlayer, alpha, beta) {
  const evaluation = GameEngine.evaluateBoard(board);
  if (evaluation.winner === aiPlayer) {
    return 10 - depth;
  }
  if (evaluation.winner === humanPlayer) {
    return depth - 10;
  }
  if (evaluation.isDraw) {
    return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < STRATEGIC_ORDER.length; i++) {
      const idx = STRATEGIC_ORDER[i];
      if (board[idx] !== null) continue;

      board[idx] = aiPlayer;
      const score = minimax(board, depth + 1, false, aiPlayer, humanPlayer, alpha, beta);
      board[idx] = null;

      if (score > bestScore) bestScore = score;
      if (bestScore > alpha) alpha = bestScore;
      if (beta <= alpha) break;
    }
    return bestScore;
  }

  let bestScore = Infinity;
  for (let i = 0; i < STRATEGIC_ORDER.length; i++) {
    const idx = STRATEGIC_ORDER[i];
    if (board[idx] !== null) continue;

    board[idx] = humanPlayer;
    const score = minimax(board, depth + 1, true, aiPlayer, humanPlayer, alpha, beta);
    board[idx] = null;

    if (score < bestScore) bestScore = score;
    if (bestScore < beta) beta = bestScore;
    if (beta <= alpha) break;
  }
  return bestScore;
}

/**
 * Computes the optimal move index (0..8) for `aiPlayer` given `board`.
 * Returns -1 if no valid moves remain or board is already terminal.
 *
 * @param {(string|null)[]} board
 * @param {'X'|'O'} aiPlayer
 * @param {{ randomizeTies?: boolean }} [options]
 * @returns {number}
 */
export function findBestMove(board, aiPlayer, options = {}) {
  if (!Array.isArray(board) || board.length !== 9) {
    throw new Error('Invalid board: expected an array of length 9.');
  }
  if (aiPlayer !== PLAYERS.X && aiPlayer !== PLAYERS.O) {
    throw new Error(`Invalid aiPlayer: ${aiPlayer}`);
  }

  const evaluation = GameEngine.evaluateBoard(board);
  if (evaluation.isTerminal) {
    return -1;
  }

  const available = GameEngine.getAvailableMoves(board);
  if (available.length === 0) {
    return -1;
  }

  // Fast path on completely empty board: center (4) or corners are strictly optimal (score 0)
  // Using center or a random corner keeps gameplay fresh while remaining 100% unbeatable.
  if (available.length === 9) {
    if (options.randomizeTies) {
      const openings = [0, 2, 4, 6, 8];
      return openings[Math.floor(Math.random() * openings.length)];
    }
    return 4;
  }

  const humanPlayer = GameEngine.getOpponent(aiPlayer);
  const workingBoard = [...board];
  let bestScore = -Infinity;
  let bestMoves = [];

  for (let i = 0; i < STRATEGIC_ORDER.length; i++) {
    const idx = STRATEGIC_ORDER[i];
    if (workingBoard[idx] !== null) continue;

    workingBoard[idx] = aiPlayer;
    const score = minimax(workingBoard, 0, false, aiPlayer, humanPlayer, -Infinity, Infinity);
    workingBoard[idx] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  if (bestMoves.length === 0) return -1;
  if (options.randomizeTies && bestMoves.length > 1) {
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }
  return bestMoves[0];
}
