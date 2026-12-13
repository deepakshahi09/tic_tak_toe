import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/gameEngine.js';
import { GAME_MODES, GAME_STATUS, PLAYERS } from '../src/config/constants.js';

describe('GameEngine', () => {
  it('initializes with empty board and X starting', () => {
    const engine = new GameEngine({ mode: GAME_MODES.LOCAL });
    const snap = engine.getSnapshot();
    assert.deepEqual(snap.board, Array(9).fill(null));
    assert.equal(snap.currentTurn, PLAYERS.X);
    assert.equal(snap.status, GAME_STATUS.PLAYING);
    assert.equal(snap.winner, null);
  });

  it('switches turns cleanly on valid moves', () => {
    const engine = new GameEngine();
    assert.equal(engine.makeMove(0).ok, true);
    assert.equal(engine.currentTurn, PLAYERS.O);
    assert.equal(engine.makeMove(4).ok, true);
    assert.equal(engine.currentTurn, PLAYERS.X);
  });

  it('prevents moving into occupied cells or out-of-bounds indices', () => {
    const engine = new GameEngine();
    assert.equal(engine.makeMove(4).ok, true);

    const occupied = engine.makeMove(4);
    assert.equal(occupied.ok, false);
    assert.equal(occupied.reason, 'CELL_OCCUPIED');
    assert.equal(engine.currentTurn, PLAYERS.O);

    assert.equal(engine.makeMove(-1).reason, 'OUT_OF_BOUNDS');
    assert.equal(engine.makeMove(9).reason, 'OUT_OF_BOUNDS');
    assert.equal(engine.makeMove(1.5).reason, 'OUT_OF_BOUNDS');
  });

  it('detects all horizontal wins', () => {
    const rows = [
      { xMoves: [0, 1, 2], oMoves: [3, 4] },
      { xMoves: [3, 4, 5], oMoves: [0, 1] },
      { xMoves: [6, 7, 8], oMoves: [0, 2] }
    ];

    for (const { xMoves, oMoves } of rows) {
      const engine = new GameEngine();
      engine.makeMove(xMoves[0]);
      engine.makeMove(oMoves[0]);
      engine.makeMove(xMoves[1]);
      engine.makeMove(oMoves[1]);
      const final = engine.makeMove(xMoves[2]);

      assert.equal(final.snapshot.status, GAME_STATUS.WON);
      assert.equal(final.snapshot.winner, PLAYERS.X);
      assert.deepEqual(final.snapshot.winningLine, xMoves);
    }
  });

  it('detects all vertical wins', () => {
    const cols = [
      { xMoves: [0, 3, 6], oMoves: [1, 2] },
      { xMoves: [1, 4, 7], oMoves: [0, 2] },
      { xMoves: [2, 5, 8], oMoves: [0, 1] }
    ];

    for (const { xMoves, oMoves } of cols) {
      const engine = new GameEngine();
      engine.makeMove(xMoves[0]);
      engine.makeMove(oMoves[0]);
      engine.makeMove(xMoves[1]);
      engine.makeMove(oMoves[1]);
      const final = engine.makeMove(xMoves[2]);

      assert.equal(final.snapshot.status, GAME_STATUS.WON);
      assert.equal(final.snapshot.winner, PLAYERS.X);
      assert.deepEqual(final.snapshot.winningLine, xMoves);
    }
  });

  it('detects both diagonal wins', () => {
    const diags = [
      { xMoves: [0, 4, 8], oMoves: [1, 2] },
      { xMoves: [2, 4, 6], oMoves: [0, 1] }
    ];

    for (const { xMoves, oMoves } of diags) {
      const engine = new GameEngine();
      engine.makeMove(xMoves[0]);
      engine.makeMove(oMoves[0]);
      engine.makeMove(xMoves[1]);
      engine.makeMove(oMoves[1]);
      const final = engine.makeMove(xMoves[2]);

      assert.equal(final.snapshot.status, GAME_STATUS.WON);
      assert.equal(final.snapshot.winner, PLAYERS.X);
      assert.deepEqual(final.snapshot.winningLine, xMoves);
    }
  });

  it('detects draw conditions accurately and blocks further moves', () => {
    const engine = new GameEngine();
    const sequence = [0, 1, 2, 4, 3, 5, 7, 6, 8];
    let last = null;
    for (const idx of sequence) {
      last = engine.makeMove(idx);
      assert.equal(last.ok, true);
    }

    assert.equal(last.snapshot.status, GAME_STATUS.DRAW);
    assert.equal(last.snapshot.winner, null);
    assert.equal(last.snapshot.scores.draws, 1);

    const extra = engine.makeMove(0);
    assert.equal(extra.ok, false);
    assert.equal(extra.reason, 'MATCH_ENDED');
  });

  it('prevents additional moves after a win and supports nextRound and restartMatch', () => {
    const engine = new GameEngine();
    engine.makeMove(0);
    engine.makeMove(3);
    engine.makeMove(1);
    engine.makeMove(4);
    engine.makeMove(2);

    assert.equal(engine.status, GAME_STATUS.WON);
    assert.equal(engine.makeMove(8).reason, 'MATCH_ENDED');

    const round2 = engine.nextRound();
    assert.equal(round2.round, 2);
    assert.equal(round2.scores.X, 1);
    assert.equal(round2.currentTurn, PLAYERS.O);
    assert.deepEqual(round2.board, Array(9).fill(null));

    const restarted = engine.resetMatch();
    assert.equal(restarted.round, 1);
    assert.deepEqual(restarted.scores, { X: 0, O: 0, draws: 0 });
    assert.equal(restarted.currentTurn, PLAYERS.X);
  });
});
