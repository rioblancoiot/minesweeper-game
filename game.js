/**
 * Minesweeper (Buscaminas) - Refactored Version
 * Modern ES6+ JavaScript with ES Modules
 * 
 * Refactor goals:
 * Separated concerns: game logic, rendering, and event handling
 * Extracted constants and configuration
 * Improved method granularity and naming
 * Added private-like properties via underscore convention
 * Enhanced readability and maintainability
 * Preserved all original features and accessibility
 */

// ============================================================================
// GAME CONFIGURATION
// ============================================================================

const DIFFICULTIES = {
  beginner: { rows: 9, cols: 9, mines: 10, label: 'Principiante' },
  intermediate: { rows: 16, cols: 16, mines: 40, label: 'Intermedio' },
  expert: { rows: 16, cols: 30, mines: 99, label: 'Experto' }
};

const CELL_STATES = {
  HIDDEN: 'hidden',
  REVEALED: 'revealed',
  FLAGGED: 'flagged'
};

const CELL_TYPES = {
  EMPTY: 0,
  MINE: -1
};

const NUMBER_COLORS = {
  1: '#3498db', // Blue
  2: '#2ecc71', // Green
  3: '#e74c3c', // Red
  4: '#9b59b6', // Purple
  5: '#e67e22', // Orange
  6: '#16a085', // Teal
  7: '#2c3e50', // Dark Blue
  8: '#7f8c8d'  // Gray
};

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1]
];

const CSS_CLASSES = {
  CELL: 'cell',
  HIDDEN: 'hidden-cell',
  FLAGGED: 'flagged',
  REVEALED: 'revealed',
  MINE: 'mine',
  WRONG_FLAG: 'wrong-flag',
  NUMBER_PREFIX: 'number-',
  SMILEY_NORMAL: '',
  SMILEY_DEAD: 'dead',
  SMILEY_WON: 'won',
  MODAL_HIDDEN: 'hidden'
};

// ============================================================================
// GAME CLASS
// ============================================================================

class MinesweeperGame {
  constructor() {
    // Game state
    this._difficulty = 'beginner';
    this._config = DIFFICULTIES[this._difficulty];
    this._board = [];
    this._gameState = 'playing'; // playing, won, lost
    this._timer = 0;
    this._timerInterval = null;
    this._minesRemaining = this._config.mines;
    this._firstClick = true;
    this._revealedCount = 0;
    this._flaggedCount = 0;
    this._totalCells = this._config.rows * this._config.cols;
    this._cellsToReveal = this._totalCells - this._config.mines;

    // DOM elements
    this._bindDomElements();

    // Initialize
    this._bindEvents();
    this._createDifficultyButtons();
    this._newGame();
  }

  // ========================================================================
  // PRIVATE METHODS - GAME LOGIC
  // ========================================================================

  _newGame() {
    this._resetGameState();
    this._resetTimer();
    this._resetUi();
    this._createBoard();
    this._renderBoard();
  }

  _resetGameState() {
    this._gameState = 'playing';
    this._firstClick = true;
    this._revealedCount = 0;
    this._flaggedCount = 0;
    this._minesRemaining = this._config.mines;
  }

  _resetTimer() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
    this._timer = 0;
    this._updateTimerDisplay();
  }

  _resetUi() {
    this._smileyElement.textContent = '😊';
    this._smileyElement.className = CSS_CLASSES.SMILEY_NORMAL;
    this._hideModals();
    this._updateMineCountDisplay();
  }

  _createBoard() {
    this._board = [];
    for (let row = 0; row < this._config.rows; row++) {
      this._board[row] = [];
      for (let col = 0; col < this._config.cols; col++) {
        this._board[row][col] = {
          type: CELL_TYPES.EMPTY,
          state: CELL_STATES.HIDDEN,
          row,
          col,
          adjacentMines: 0
        };
      }
    }
  }

  _placeMines(excludeRow, excludeCol) {
    const totalCells = this._config.rows * this._config.cols;
    const minePositions = new Set();

    while (minePositions.size < this._config.mines) {
      const pos = Math.floor(Math.random() * totalCells);
      const row = Math.floor(pos / this._config.cols);
      const col = pos % this._config.cols;

      // Skip first click and adjacent cells
      if (Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1) {
        continue;
      }

      minePositions.add(pos);
    }

    minePositions.forEach(pos => {
      const row = Math.floor(pos / this._config.cols);
      const col = pos % this._config.cols;
      this._board[row][col].type = CELL_TYPES.MINE;
    });

    this._calculateAdjacentMines();
  }

  _calculateAdjacentMines() {
    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cell = this._board[row][col];
        if (cell.type === CELL_TYPES.MINE) continue;

        let count = 0;
        for (const [dr, dc] of DIRECTIONS) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr >= 0 && nr < this._config.rows && nc >= 0 && nc < this._config.cols) {
            if (this._board[nr][nc].type === CELL_TYPES.MINE) {
              count++;
            }
          }
        }
        cell.adjacentMines = count;
      }
    }
  }

  _revealCell(row, col) {
    if (row < 0 || row >= this._config.rows || col < 0 || col >= this._config.cols) return;

    const cell = this._board[row][col];
    if (cell.state !== CELL_STATES.HIDDEN) return;

    cell.state = CELL_STATES.REVEALED;
    this._revealedCount++;
    this._updateCellDisplay(row, col);

    if (cell.type === CELL_TYPES.MINE) {
      this._gameOver(row, col);
      return;
    }

    if (cell.adjacentMines === 0) {
      this._revealAdjacentEmptyCells(row, col);
    }

    this._checkWinCondition();
  }

  _revealAdjacentEmptyCells(row, col) {
    for (const [dr, dc] of DIRECTIONS) {
      this._revealCell(row + dr, col + dc);
    }
  }

  _toggleFlag(row, col) {
    if (this._gameState !== 'playing') return;

    const cell = this._board[row][col];
    if (cell.state === CELL_STATES.REVEALED) return;

    if (cell.state === CELL_STATES.HIDDEN) {
      // Allow flagging even if mine count exhausted (flag can be wrong)
      cell.state = CELL_STATES.FLAGGED;
      this._flaggedCount++;
      this._minesRemaining--;
    } else if (cell.state === CELL_STATES.FLAGGED) {
      cell.state = CELL_STATES.HIDDEN;
      this._flaggedCount--;
      this._minesRemaining++;
    }

    this._updateMineCountDisplay();
    this._updateCellDisplay(row, col);
    this._checkWinCondition();
  }

  _checkWinCondition() {
    // Win condition 1: all non-mine cells revealed
    if (this._revealedCount === this._cellsToReveal) {
      this._gameWon();
      return;
    }
    // Win condition 2: all mines correctly flagged AND all non-mines revealed
    // (i.e. every mine is flagged and every non-mine is revealed)
    let allMinesFlagged = true;
    let allNonMinesRevealed = true;
    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cell = this._board[row][col];
        if (cell.type === CELL_TYPES.MINE && cell.state !== CELL_STATES.FLAGGED) {
          allMinesFlagged = false;
        }
        if (cell.type !== CELL_TYPES.MINE && cell.state !== CELL_STATES.REVEALED) {
          allNonMinesRevealed = false;
        }
      }
    }
    if (allMinesFlagged && allNonMinesRevealed) {
      this._gameWon();
    }
  }

  _gameWon() {
    this._gameState = 'won';
    this._stopTimer();
    this._updateSmiley('😎', CSS_CLASSES.SMILEY_WON);
    this._flagAllRemainingMines();
    this._updateMineCountDisplay();
    this._showWinModal();
  }

  _gameOver(clickedRow, clickedCol) {
    this._gameState = 'lost';
    this._stopTimer();
    this._updateSmiley('💀', CSS_CLASSES.SMILEY_DEAD);
    this._revealAllMines(clickedRow, clickedCol);
    this._showWrongFlags();
    this._updateFinalTimeDisplay(clickedRow, clickedCol);
    this._showGameOverModal();
  }

  _flagAllRemainingMines() {
    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cell = this._board[row][col];
        if (cell.type === CELL_TYPES.MINE && cell.state !== CELL_STATES.FLAGGED) {
          cell.state = CELL_STATES.FLAGGED;
          this._updateCellDisplay(row, col);
        }
      }
    }
  }

  _revealAllMines(clickedRow, clickedCol) {
    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cell = this._board[row][col];
        if (cell.type === CELL_TYPES.MINE) {
          if (cell.state === CELL_STATES.FLAGGED) {
            // Correctly flagged - keep as flagged
            continue;
          }
          // Reveal the mine
          cell.state = CELL_STATES.REVEALED;
          this._updateCellDisplay(row, col);
          // Highlight the mine that was clicked (the one that caused the loss)
          if (row === clickedRow && col === clickedCol) {
            const el = this._getCellElement(row, col);
            if (el) el.classList.add('exploded');
          }
        }
      }
    }
  }

  _showWrongFlags() {
    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cell = this._board[row][col];
        if (cell.state === CELL_STATES.FLAGGED && cell.type === CELL_TYPES.EMPTY) {
          this._showWrongFlag(row, col);
        }
      }
    }
  }

  _showWrongFlag(row, col) {
    const cellElement = this._getCellElement(row, col);
    if (cellElement) {
      cellElement.classList.add(CSS_CLASSES.WRONG_FLAG);
      cellElement.textContent = '❌';
    }
  }

  // ========================================================================
  // PRIVATE METHODS - RENDERING & UI
  // ========================================================================

  _bindDomElements() {
    this._boardElement = document.getElementById('game-board');
    this._timerElement = document.getElementById('timer');
    this._mineCountElement = document.getElementById('mine-count');
    this._smileyElement = document.getElementById('smiley');
    this._gameOverModal = document.getElementById('game-over-modal');
    this._winModal = document.getElementById('win-modal');
    this._finalTimeLose = document.getElementById('final-time-lose');
    this._finalTimeWin = document.getElementById('final-time-win');
    this._difficultyContainer = document.querySelector('.difficulty-selector');
  }

  _renderBoard() {
    this._boardElement.innerHTML = '';
    this._boardElement.style.gridTemplateColumns = `repeat(${this._config.cols}, 40px)`;
    this._boardElement.style.gridTemplateRows = `repeat(${this._config.rows}, 40px)`;

    for (let row = 0; row < this._config.rows; row++) {
      for (let col = 0; col < this._config.cols; col++) {
        const cellElement = this._createCellElement(this._board[row][col]);
        this._boardElement.appendChild(cellElement);
      }
    }

    this._adjustCellSize();
  }

  _createCellElement(cell) {
    const cellElement = document.createElement('button');
    cellElement.className = CSS_CLASSES.CELL;
    cellElement.dataset.row = cell.row;
    cellElement.dataset.col = cell.col;
    cellElement.setAttribute('aria-label', this._getCellAriaLabel(cell));
    cellElement.setAttribute('role', 'button');
    cellElement.setAttribute('tabindex', '0');

    // Left click - reveal
    cellElement.addEventListener('click', (e) => {
      if (e.button === 0) {
        this._handleCellClick(cell.row, cell.col);
      }
    });

    // Right click - flag
    cellElement.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._toggleFlag(cell.row, cell.col);
    });

    // Keyboard support
    cellElement.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._handleCellClick(cell.row, cell.col);
      } else if (e.key === 'f' || e.key === 'F' || e.key === 'ContextMenu') {
        e.preventDefault();
        this._toggleFlag(cell.row, cell.col);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._focusCell(cell.row - 1, cell.col);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._focusCell(cell.row + 1, cell.col);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this._focusCell(cell.row, cell.col - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this._focusCell(cell.row, cell.col + 1);
      }
    });

    this._updateCellElement(cellElement, cell);
    return cellElement;
  }

  _updateCellElement(cellElement, cell) {
    // Reset classes and content
    cellElement.classList.remove(
      CSS_CLASSES.REVEALED,
      CSS_CLASSES.FLAGGED,
      CSS_CLASSES.MINE,
      `${CSS_CLASSES.NUMBER_PREFIX}1`,
      `${CSS_CLASSES.NUMBER_PREFIX}2`,
      `${CSS_CLASSES.NUMBER_PREFIX}3`,
      `${CSS_CLASSES.NUMBER_PREFIX}4`,
      `${CSS_CLASSES.NUMBER_PREFIX}5`,
      `${CSS_CLASSES.NUMBER_PREFIX}6`,
      `${CSS_CLASSES.NUMBER_PREFIX}7`,
      `${CSS_CLASSES.NUMBER_PREFIX}8`
    );
    cellElement.textContent = '';
    cellElement.style.color = '';

    switch (cell.state) {
      case CELL_STATES.HIDDEN:
        cellElement.classList.add(CSS_CLASSES.HIDDEN);
        cellElement.removeAttribute('aria-label');
        cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, oculta`);
        break;

      case CELL_STATES.FLAGGED:
        cellElement.classList.add(CSS_CLASSES.FLAGGED);
        cellElement.textContent = '🚩';
        cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, marcada con bandera`);
        break;

      case CELL_STATES.REVEALED:
        cellElement.classList.add(CSS_CLASSES.REVEALED);
        cellElement.removeAttribute('aria-label');

        if (cell.type === CELL_TYPES.MINE) {
          cellElement.classList.add(CSS_CLASSES.MINE);
          cellElement.textContent = '💣';
          cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, mina`);
        } else if (cell.adjacentMines > 0) {
          cellElement.textContent = cell.adjacentMines;
          cellElement.classList.add(`${CSS_CLASSES.NUMBER_PREFIX}${cell.adjacentMines}`);
          cellElement.style.color = NUMBER_COLORS[cell.adjacentMines];
          cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, ${cell.adjacentMines} minas adyacentes`);
        } else {
          cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, vacía`);
        }
        break;
    }
  }

  _updateCellDisplay(row, col) {
    const cellElement = this._getCellElement(row, col);
    if (cellElement) {
      this._updateCellElement(cellElement, this._board[row][col]);
    }
  }

  _getCellElement(row, col) {
    return this._boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
  }

  _focusCell(row, col) {
    if (row >= 0 && row < this._config.rows && col >= 0 && col < this._config.cols) {
      const cellElement = this._getCellElement(row, col);
      if (cellElement) {
        cellElement.focus();
      }
    }
  }

  _handleBoardKeydown(e) {
    if (this._gameState !== 'playing') return;

    const active = document.activeElement;
    if (!active.classList.contains(CSS_CLASSES.CELL)) return;

    const row = parseInt(active.dataset.row, 10);
    const col = parseInt(active.dataset.col, 10);
    let newRow = row;
    let newCol = col;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        newRow = Math.max(0, row - 1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        newRow = Math.min(this._config.rows - 1, row + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        newCol = Math.max(0, col - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        newCol = Math.min(this._config.cols - 1, col + 1);
        break;
      default:
        return;
    }

    this._focusCell(newRow, newCol);
  }

  _handleCellClick(row, col) {
    if (this._gameState !== 'playing') return;

    const cell = this._board[row][col];
    if (cell.state === CELL_STATES.FLAGGED || cell.state === CELL_STATES.REVEALED) return;

    if (this._firstClick) {
      this._firstClick = false;
      this._placeMines(row, col);
      this._startTimer();
    }

    this._revealCell(row, col);
  }

  // ========================================================================
  // PRIVATE METHODS - TIMER
  // ========================================================================

  _startTimer() {
    this._timerInterval = setInterval(() => {
      this._timer++;
      this._updateTimerDisplay();
    }, 1000);
  }

  _stopTimer() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
  }

  _updateTimerDisplay() {
    this._timerElement.textContent = this._formatTime(this._timer);
  }

  _formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `${secs}s`;
  }

  _updateFinalTimeDisplay(clickedRow, clickedCol) {
    // For game over, show time when lost
    this._finalTimeLose.textContent = `Tiempo: ${this._formatTime(this._timer)}`;
    // For win, updated in _gameWon
  }

  // ========================================================================
  // PRIVATE METHODS - UI HELPERS
  // ========================================================================

  _updateSmiley(text, className) {
    this._smileyElement.textContent = text;
    this._smileyElement.className = className;
  }

  _updateMineCountDisplay() {
    this._mineCountElement.textContent = String(this._minesRemaining).padStart(3, '0');
  }

  _updateTimer() {
    this._timerElement.textContent = this._formatTime(this._timer);
  }

  _showModal(modal) {
    modal.classList.remove(CSS_CLASSES.MODAL_HIDDEN);
    const button = modal.querySelector('button');
    if (button) {
      setTimeout(() => button.focus(), 100);
    }
  }

  _hideModals() {
    this._gameOverModal.classList.add(CSS_CLASSES.MODAL_HIDDEN);
    this._winModal.classList.add(CSS_CLASSES.MODAL_HIDDEN);
  }

  _showGameOverModal() {
    this._showModal(this._gameOverModal);
  }

  _showWinModal() {
    this._showModal(this._winModal);
  }

  _createDifficultyButtons() {
    this._difficultyContainer.innerHTML = '';
    Object.entries(DIFFICULTIES).forEach(([key, config]) => {
      const btn = document.createElement('button');
      btn.className = `difficulty-btn ${key === this._difficulty ? 'active' : ''}`;
      btn.dataset.difficulty = key;
      btn.textContent = `${config.label} (${config.rows}×${config.cols}, ${config.mines} minas)`;
      btn.setAttribute('aria-pressed', key === this._difficulty);
      btn.addEventListener('click', () => this._setDifficulty(key));
      this._difficultyContainer.appendChild(btn);
    });
  }

  _setDifficulty(difficulty) {
    if (this._difficulty === difficulty) return;
    this._difficulty = difficulty;
    this._config = DIFFICULTIES[difficulty];
    this._minesRemaining = this._config.mines;
    this._totalCells = this._config.rows * this._config.cols;
    this._cellsToReveal = this._totalCells - this._config.mines;

    // Update active button state
    this._difficultyContainer.querySelectorAll('.difficulty-btn').forEach(btn => {
      const isActive = btn.dataset.difficulty === difficulty;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive);
    });

    this._newGame();
  }

  // ========================================================================
  // PRIVATE METHODS - EVENT BINDING
  // ========================================================================

  _bindEvents() {
    // Smiley face - new game
    this._smileyElement.addEventListener('click', () => this._newGame());
    this._smileyElement.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._newGame();
      }
    });

    // Modal restart buttons
    document.getElementById('restart-game-over').addEventListener('click', () => this._newGame());
    document.getElementById('restart-win').addEventListener('click', () => this._newGame());

    document.getElementById('restart-game-over').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._newGame();
      }
    });
    document.getElementById('restart-win').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._newGame();
      }
    });

    // Prevent context menu on cells
    document.addEventListener('contextmenu', (e) => {
      if (e.target.classList.contains(CSS_CLASSES.CELL)) {
        e.preventDefault();
      }
    });

    // Keyboard navigation for board
    this._boardElement.addEventListener('keydown', (e) => this._handleBoardKeydown(e));
  }

  _adjustCellSize() {
    // Responsive cell sizing can be handled via CSS
    // This placeholder exists for potential future JS-based sizing
  }

  _getCellAriaLabel(cell) {
    const stateLabels = {
      [CELL_STATES.HIDDEN]: `oculta`,
      [CELL_STATES.FLAGGED]: `marcada con bandera`,
      [CELL_STATES.REVEALED]: cell.type === CELL_TYPES.MINE
        ? `mina`
        : cell.adjacentMines > 0
          ? `${cell.adjacentMines} minas adyacentes`
          : `vacía`
    };
    return `Celda ${cell.row + 1}, ${cell.col + 1}, ${stateLabels[cell.state]}`;
  }

  // ========================================================================
  // PUBLIC API (for potential external use)
  // ========================================================================

  // Expose getters for debugging or inspection if needed
  get state() {
    return {
      gameState: this._gameState,
      timer: this._timer,
      minesRemaining: this._minesRemaining,
      revealedCount: this._revealedCount,
      flaggedCount: this._flaggedCount,
      difficulty: this._difficulty
    };
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.minesweeperGame = new MinesweeperGame();
});

// Handle visibility change to pause/resume timer when tab is hidden/shown
document.addEventListener('visibilitychange', () => {
  if (window.minesweeperGame && window.minesweeperGame.state.gameState === 'playing') {
    if (document.hidden) {
      window.minesweeperGame._stopTimer();
    } else {
      window.minesweeperGame._startTimer();
    }
  }
});

// Export for potential module usage (if used as ES module elsewhere)
export { MinesweeperGame, DIFFICULTIES };