import Phaser from 'phaser';
import { PLAYERS, THEME } from '../../config/constants.js';

const CELL_COORDS = ['A1', 'B1', 'C1', 'A2', 'B2', 'C2', 'A3', 'B3', 'C3'];

/**
 * Interactive 3x3 Phaser 3 Arena board scene.
 * Precision architectural styling with quiet coordinate labels,
 * clean Teal (X) and Amber (O) strokes, winning beam, and brief 1-shot confetti.
 */
export class ArenaScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArenaScene' });
    this.isVisible = false;
    this.interactive = false;
    this.reducedMotion = false;
    this.currentTurn = PLAYERS.X;
    this.boardState = Array(9).fill(null);
    this.winningLine = null;
    this.hoveredIndex = -1;
    this.keyboardFocusIndex = -1;
    this.onCellSelect = null;

    this.boardContainer = null;
    this.frameGraphics = null;
    this.cellContainers = [];
    this.cellBgGraphics = [];
    this.cellHoverGraphics = [];
    this.cellFocusGraphics = [];
    this.cellMarkGraphics = [];
    this.cellCoordTexts = [];
    this.winLineGraphics = null;
    this.confettiEmitter = null;

    this.layout = {
      centerX: 0,
      centerY: 0,
      boardSize: 360,
      cellSize: 108,
      gap: 10,
      startOffset: 0
    };
    this.activeTweens = [];
  }

  create() {
    this.boardContainer = this.add.container(0, 0);
    this.frameGraphics = this.add.graphics();
    this.boardContainer.add(this.frameGraphics);

    for (let i = 0; i < 9; i++) {
      const cellContainer = this.add.container(0, 0);
      const bg = this.add.graphics();
      const hover = this.add.graphics();
      const focus = this.add.graphics();
      const mark = this.add.graphics();
      const coord = this.add.text(0, 0, CELL_COORDS[i], {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '11px',
        color: '#6e788a'
      });
      coord.setAlpha(0.75);

      cellContainer.add([bg, hover, focus, coord, mark]);
      cellContainer.setInteractive(
        new Phaser.Geom.Rectangle(-50, -50, 100, 100),
        Phaser.Geom.Rectangle.Contains
      );

      cellContainer.on('pointerover', () => {
        if (!this.isVisible || !this.interactive) return;
        if (this.boardState[i] !== null) return;
        this.hoveredIndex = i;
        this.#renderCellHover(i, true);
      });

      cellContainer.on('pointerout', () => {
        if (this.hoveredIndex === i) {
          this.hoveredIndex = -1;
        }
        this.#renderCellHover(i, false);
      });

      cellContainer.on('pointerdown', () => {
        if (!this.isVisible || !this.interactive) return;
        this.#clearHoverAll();
        if (typeof this.onCellSelect === 'function') {
          this.onCellSelect(i);
        }
      });

      this.boardContainer.add(cellContainer);
      this.cellContainers.push(cellContainer);
      this.cellBgGraphics.push(bg);
      this.cellHoverGraphics.push(hover);
      this.cellFocusGraphics.push(focus);
      this.cellMarkGraphics.push(mark);
      this.cellCoordTexts.push(coord);
    }

    this.winLineGraphics = this.add.graphics();
    this.boardContainer.add(this.winLineGraphics);

    this.confettiEmitter = this.add.particles(0, 0, 'confetti-shard', {
      speed: { min: 110, max: 320 },
      angle: { min: 220, max: 320 },
      gravityY: 380,
      scale: { start: 0.9, end: 0.2 },
      rotate: { min: 0, max: 360 },
      lifespan: { min: 700, max: 1200 },
      tint: [THEME.cyan, THEME.purple, THEME.emerald, 0xf3f5f8],
      emitting: false
    });

    this.boardContainer.setVisible(false);
    this.#computeLayout(this.scale.width, this.scale.height);

    this.scale.on('resize', this.#handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.#handleResize, this);
    });
  }

  setCellSelectHandler(handler) {
    this.onCellSelect = handler;
  }

  setVisible(visible) {
    this.isVisible = Boolean(visible);
    if (!this.boardContainer) return;

    this.boardContainer.setVisible(this.isVisible);
    if (this.isVisible) {
      this.#computeLayout(this.scale.width, this.scale.height);
      if (!this.reducedMotion) {
        this.boardContainer.setAlpha(0);
        this.tweens.add({
          targets: this.boardContainer,
          alpha: 1,
          duration: 200,
          ease: 'Cubic.easeOut'
        });
      } else {
        this.boardContainer.setAlpha(1);
      }
    } else {
      this.#clearHoverAll();
      this.setKeyboardFocus(-1);
    }
  }

  setInteractive(enabled) {
    this.interactive = Boolean(enabled);
    if (!this.interactive) {
      this.#clearHoverAll();
    }
    this.#updateCursor();
  }

  setCurrentTurn(player) {
    this.currentTurn = player;
    if (this.hoveredIndex !== -1 && this.boardState[this.hoveredIndex] === null && this.interactive) {
      this.#renderCellHover(this.hoveredIndex, true);
    }
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  setKeyboardFocus(index) {
    const prev = this.keyboardFocusIndex;
    this.keyboardFocusIndex = index;
    if (prev >= 0 && prev < 9) {
      this.#renderCellFocus(prev, false);
    }
    if (index >= 0 && index < 9 && this.isVisible) {
      this.#renderCellFocus(index, true);
    }
  }

  resetBoard(board = Array(9).fill(null)) {
    this.#stopActiveTweens();
    this.boardState = [...board];
    this.winningLine = null;
    this.hoveredIndex = -1;

    if (this.winLineGraphics) {
      this.winLineGraphics.clear();
    }

    for (let i = 0; i < 9; i++) {
      this.cellMarkGraphics[i]?.clear();
      this.cellHoverGraphics[i]?.clear();
      this.#drawCellBackground(i, false);
    }
  }

  animateMove(index, player) {
    if (index < 0 || index > 8) return;
    this.boardState[index] = player;
    this.#renderCellHover(index, false);

    const markG = this.cellMarkGraphics[index];
    if (!markG) return;

    markG.clear();

    if (this.reducedMotion) {
      this.#drawStaticMark(markG, player, 1);
      return;
    }

    const progress = { value: 0 };
    const drawTween = this.tweens.add({
      targets: progress,
      value: 1,
      duration: player === PLAYERS.X ? 180 : 210,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        markG.clear();
        this.#drawStaticMark(markG, player, progress.value);
      }
    });
    this.activeTweens.push(drawTween);
  }

  animateWin(line, winner, emitConfetti = true) {
    if (!Array.isArray(line) || line.length !== 3) return;
    this.winningLine = [...line];

    for (const idx of line) {
      this.#drawCellBackground(idx, true, winner);
    }

    const p0 = this.#getCellLocalCenter(line[0]);
    const p2 = this.#getCellLocalCenter(line[2]);
    const color = winner === PLAYERS.X ? THEME.cyan : THEME.purpleBright;

    if (this.reducedMotion) {
      this.#drawWinLineSegment(p0.x, p0.y, p2.x, p2.y, color);
    } else {
      const progress = { t: 0 };
      const lineTween = this.tweens.add({
        targets: progress,
        t: 1,
        duration: 240,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          const cx = Phaser.Math.Linear(p0.x, p2.x, progress.t);
          const cy = Phaser.Math.Linear(p0.y, p2.y, progress.t);
          this.#drawWinLineSegment(p0.x, p0.y, cx, cy, color);
        }
      });
      this.activeTweens.push(lineTween);
    }

    if (emitConfetti && !this.reducedMotion && this.confettiEmitter) {
      this.confettiEmitter.setPosition(this.layout.centerX, this.layout.centerY);
      this.confettiEmitter.explode(28);
    }
  }

  #drawWinLineSegment(x1, y1, x2, y2, color) {
    if (!this.winLineGraphics) return;
    this.winLineGraphics.clear();
    this.winLineGraphics.lineStyle(5, color, 0.95);
    this.winLineGraphics.lineBetween(x1, y1, x2, y2);
  }

  #drawStaticMark(g, player, progress = 1) {
    const r = this.layout.cellSize * 0.25;
    const strokeWidth = Math.max(4, Math.round(this.layout.cellSize * 0.072));

    if (player === PLAYERS.X) {
      const color = THEME.cyan;
      const p1 = Math.min(1, progress * 2);
      if (p1 > 0) {
        g.lineStyle(strokeWidth, color, 1);
        g.lineBetween(-r, -r, Phaser.Math.Linear(-r, r, p1), Phaser.Math.Linear(-r, r, p1));
      }
      const p2 = Math.max(0, (progress - 0.5) * 2);
      if (p2 > 0) {
        g.lineStyle(strokeWidth, color, 1);
        g.lineBetween(r, -r, Phaser.Math.Linear(r, -r, p2), Phaser.Math.Linear(-r, r, p2));
      }
    } else {
      const color = THEME.purpleBright;
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + Math.PI * 2 * progress;
      g.lineStyle(strokeWidth, color, 1);
      g.beginPath();
      g.arc(0, 0, r, startAngle, endAngle, false);
      g.strokePath();
    }
  }

  #drawCellBackground(index, isWinner = false, winner = null) {
    const bg = this.cellBgGraphics[index];
    if (!bg) return;

    const half = this.layout.cellSize / 2;
    const radius = 8;
    bg.clear();

    if (isWinner) {
      const tint = winner === PLAYERS.X ? THEME.cyan : THEME.purpleBright;
      bg.fillStyle(tint, 0.12);
      bg.fillRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);
      bg.lineStyle(1.5, tint, 0.7);
      bg.strokeRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);
    } else {
      bg.fillStyle(THEME.surface, 1);
      bg.fillRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);
      bg.lineStyle(1, THEME.borderGlow, 1);
      bg.strokeRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);
    }
  }

  #renderCellHover(index, active) {
    const hover = this.cellHoverGraphics[index];
    if (!hover) return;
    hover.clear();

    if (!active || !this.interactive || this.boardState[index] !== null) {
      this.#updateCursor();
      return;
    }

    const half = this.layout.cellSize / 2;
    const radius = 8;
    const accent = this.currentTurn === PLAYERS.X ? THEME.cyan : THEME.purpleBright;

    hover.fillStyle(THEME.surfaceLight, 1);
    hover.fillRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);
    hover.lineStyle(1.5, accent, 0.45);
    hover.strokeRoundedRect(-half, -half, this.layout.cellSize, this.layout.cellSize, radius);

    const r = this.layout.cellSize * 0.25;
    const sw = Math.max(4, Math.round(this.layout.cellSize * 0.068));
    hover.lineStyle(sw, accent, 0.22);
    if (this.currentTurn === PLAYERS.X) {
      hover.lineBetween(-r, -r, r, r);
      hover.lineBetween(r, -r, -r, r);
    } else {
      hover.strokeCircle(0, 0, r);
    }

    this.#updateCursor();
  }

  #renderCellFocus(index, active) {
    const focus = this.cellFocusGraphics[index];
    if (!focus) return;
    focus.clear();
    if (!active) return;

    const half = this.layout.cellSize / 2 - 2;
    focus.lineStyle(2, THEME.cyan, 0.9);
    focus.strokeRoundedRect(-half, -half, half * 2, half * 2, 7);
  }

  #clearHoverAll() {
    this.hoveredIndex = -1;
    for (let i = 0; i < 9; i++) {
      this.cellHoverGraphics[i]?.clear();
    }
    this.#updateCursor();
  }

  #updateCursor() {
    if (!this.input) return;
    const canClickHovered =
      this.isVisible &&
      this.interactive &&
      this.hoveredIndex >= 0 &&
      this.boardState[this.hoveredIndex] === null;
    this.input.setDefaultCursor(canClickHovered ? 'pointer' : 'default');
  }

  #handleResize(gameSize) {
    this.#computeLayout(gameSize.width, gameSize.height);
  }

  #computeLayout(width, height) {
    if (!this.boardContainer) return;

    const isCompactHeight = height < 680;
    const topReserve = width < 640 ? (isCompactHeight ? 136 : 158) : 154;
    const bottomReserve = width < 640 ? 84 : 96;
    const availH = Math.max(190, height - topReserve - bottomReserve);
    const availW = Math.max(190, width - (width < 640 ? 28 : 80));

    const boardSize = Math.min(420, availW, availH);
    const padding = Math.round(boardSize * 0.04);
    const gap = Math.max(8, Math.round(boardSize * 0.028));
    const cellSize = Math.floor((boardSize - padding * 2 - gap * 2) / 3);
    const actualBoardSize = cellSize * 3 + gap * 2 + padding * 2;

    const centerX = Math.round(width / 2);
    const centerY = Math.round(topReserve + availH / 2);

    this.layout = {
      centerX,
      centerY,
      boardSize: actualBoardSize,
      cellSize,
      gap,
      startOffset: -(cellSize + gap)
    };

    this.boardContainer.setPosition(centerX, centerY);

    const halfBoard = actualBoardSize / 2;
    this.frameGraphics.clear();
    this.frameGraphics.fillStyle(THEME.bgNavy, 1);
    this.frameGraphics.fillRoundedRect(-halfBoard, -halfBoard, actualBoardSize, actualBoardSize, 14);
    this.frameGraphics.lineStyle(1, THEME.borderGlow, 1);
    this.frameGraphics.strokeRoundedRect(-halfBoard, -halfBoard, actualBoardSize, actualBoardSize, 14);

    for (let i = 0; i < 9; i++) {
      const pos = this.#getCellLocalCenter(i);
      const cellContainer = this.cellContainers[i];
      cellContainer.setPosition(pos.x, pos.y);

      const hitHalf = cellSize / 2;
      if (cellContainer.input && cellContainer.input.hitArea) {
        cellContainer.input.hitArea.setTo(-hitHalf, -hitHalf, cellSize, cellSize);
      }

      const coord = this.cellCoordTexts[i];
      if (coord) {
        coord.setPosition(-hitHalf + 7, -hitHalf + 5);
        coord.setFontSize(cellSize < 85 ? '9px' : '11px');
      }

      const isWinnerCell = Array.isArray(this.winningLine) && this.winningLine.includes(i);
      const winnerSymbol = isWinnerCell ? this.boardState[i] : null;
      this.#drawCellBackground(i, isWinnerCell, winnerSymbol);

      if (this.boardState[i] !== null) {
        this.cellMarkGraphics[i].clear();
        this.#drawStaticMark(this.cellMarkGraphics[i], this.boardState[i], 1);
      }

      if (this.keyboardFocusIndex === i) {
        this.#renderCellFocus(i, true);
      }
    }

    if (this.winningLine) {
      const p0 = this.#getCellLocalCenter(this.winningLine[0]);
      const p2 = this.#getCellLocalCenter(this.winningLine[2]);
      const winner = this.boardState[this.winningLine[0]];
      const color = winner === PLAYERS.X ? THEME.cyan : THEME.purpleBright;
      this.#drawWinLineSegment(p0.x, p0.y, p2.x, p2.y, color);
    }
  }

  #getCellLocalCenter(index) {
    const row = Math.floor(index / 3);
    const col = index % 3;
    const step = this.layout.cellSize + this.layout.gap;
    return {
      x: this.layout.startOffset + col * step,
      y: this.layout.startOffset + row * step
    };
  }

  #stopActiveTweens() {
    for (const tween of this.activeTweens) {
      if (tween && typeof tween.stop === 'function') {
        tween.stop();
      }
    }
    this.activeTweens = [];
  }
}
