import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES, PLAYERS } from '../src/config/constants.js';
import { GameEngine } from '../src/core/gameEngine.js';
import { chooseAIMove } from '../src/ai/difficulty.js';
import { findBestMove } from '../src/ai/minimax.js';

describe('AI Engine', () => {
  it('Easy AI always chooses a valid empty cell and returns -1 on full board', () => {
    const board = ['X', 'O', 'X', null, 'O', null, 'X', null, 'O'];
    for (let i = 0; i < 25; i++) {
      const move = chooseAIMove(board, PLAYERS.X, DIFFICULTIES.EASY);
      assert.ok([3, 5, 7].includes(move));
    }

    const fullBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    assert.equal(chooseAIMove(fullBoard, PLAYERS.X, DIFFICULTIES.EASY), -1);
  });

  it('Medium AI takes immediate winning moves and blocks opponent threats', () => {
    const winBoard = ['O', 'O', null, 'X', 'X', null, null, null, null];
    assert.equal(chooseAIMove(winBoard, PLAYERS.O, DIFFICULTIES.MEDIUM), 2);

    const blockBoard = ['X', null, null, null, 'X', null, 'O', null, null];
    assert.equal(chooseAIMove(blockBoard, PLAYERS.O, DIFFICULTIES.MEDIUM), 8);
  });

  it('Impossible Minimax AI never selects an occupied cell and prefers fastest win', () => {
    const board = ['O', 'O', null, 'X', 'X', null, 'X', null, null];
    const move = findBestMove(board, PLAYERS.O);
    assert.equal(move, 2);
    assert.equal(board[move], null);
  });

  it('Impossible Minimax AI is mathematically unbeatable across ALL possible human games (as X and as O)', () => {
    function verifyUnbeatable(board, currentTurn, aiPlayer) {
      const evaluation = GameEngine.evaluateBoard(board);
      if (evaluation.isTerminal) {
        assert.notEqual(evaluation.winner, GameEngine.getOpponent(aiPlayer));
        return 1;
      }

      if (currentTurn === aiPlayer) {
        const move = findBestMove(board, aiPlayer, { randomizeTies: false });
        assert.ok(move >= 0);
        assert.equal(board[move], null);

        board[move] = aiPlayer;
        const count = verifyUnbeatable(board, GameEngine.getOpponent(aiPlayer), aiPlayer);
        board[move] = null;
        return count;
      }

      let gamesChecked = 0;
      for (let idx = 0; idx < 9; idx++) {
        if (board[idx] !== null) continue;
        board[idx] = currentTurn;
        gamesChecked += verifyUnbeatable(board, aiPlayer, aiPlayer);
        board[idx] = null;
      }
      return gamesChecked;
    }

    const gamesAsO = verifyUnbeatable(Array(9).fill(null), PLAYERS.X, PLAYERS.O);
    assert.ok(gamesAsO > 100);

    const gamesAsX = verifyUnbeatable(Array(9).fill(null), PLAYERS.X, PLAYERS.X);
    assert.ok(gamesAsX > 50);
  });
});
