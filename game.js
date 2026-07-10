/**
 * Minesweeper (Buscaminas) - Complete Game Implementation
 * Modern ES6+ JavaScript with ES Modules
 * Features: Configurable difficulties, timer, flags, win/lose detection, animations, accessibility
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
    1: '#3498db',  // Blue
    2: '#2ecc71',  // Green
    3: '#e74c3c',  // Red
    4: '#9b59b6',  // Purple
    5: '#e67e22',  // Orange
    6: '#16a085',  // Teal
    7: '#2c3e50',  // Dark Blue
    8: '#7f8c8d'   // Gray
};

// Direction vectors for 8 neighbors
const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
];

// ============================================================================
// GAME CLASS
// ============================================================================

class MinesweeperGame {
    constructor() {
        // Game state
        this.difficulty = 'beginner';
        this.config = DIFFICULTIES[this.difficulty];
        this.board = [];
        this.gameState = 'playing'; // playing, won, lost
        this.timer = 0;
        this.timerInterval = null;
        this.minesRemaining = this.config.mines;
        this.firstClick = true;
        this.revealedCount = 0;
        this.flaggedCount = 0;
        this.totalCells = this.config.rows * this.config.cols;
        this.cellsToReveal = this.totalCells - this.config.mines;
        
        // DOM Elements
        this.boardElement = document.getElementById('game-board');
        this.timerElement = document.getElementById('timer');
        this.mineCountElement = document.getElementById('mine-count');
        this.smileyElement = document.getElementById('smiley');
        this.gameOverModal = document.getElementById('game-over-modal');
        this.winModal = document.getElementById('win-modal');
        this.finalTimeLose = document.getElementById('final-time-lose');
        this.finalTimeWin = document.getElementById('final-time-win');
        this.difficultyContainer = document.querySelector('.difficulty-selector');
        
        // Bind events and initialize
        this.bindEvents();
        this.createDifficultyButtons();
        this.newGame();
    }

    // ========================================================================
    // EVENT BINDING
    // ========================================================================

    bindEvents() {
        // Smiley face - new game
        this.smileyElement.addEventListener('click', () => this.newGame());
        this.smileyElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.newGame();
            }
        });

        // Modal restart buttons
        document.getElementById('restart-game-over').addEventListener('click', () => this.newGame());
        document.getElementById('restart-win').addEventListener('click', () => this.newGame());

        document.getElementById('restart-game-over').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.newGame(); }
        });
        document.getElementById('restart-win').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.newGame(); }
        });

        // Prevent context menu on cells
        document.addEventListener('contextmenu', (e) => {
            if (e.target.classList.contains('cell')) {
                e.preventDefault();
            }
        });

        // Keyboard navigation for board
        this.boardElement.addEventListener('keydown', (e) => this.handleBoardKeydown(e));
    }

    // ========================================================================
    // DIFFICULTY MANAGEMENT
    // ========================================================================

    createDifficultyButtons() {
        this.difficultyContainer.innerHTML = '';
        Object.entries(DIFFICULTIES).forEach(([key, config]) => {
            const btn = document.createElement('button');
            btn.className = `difficulty-btn ${key === this.difficulty ? 'active' : ''}`;
            btn.dataset.difficulty = key;
            btn.textContent = `${config.label} (${config.rows}×${config.cols}, ${config.mines} minas)`;
            btn.setAttribute('aria-pressed', key === this.difficulty);
            btn.addEventListener('click', () => this.setDifficulty(key));
            this.difficultyContainer.appendChild(btn);
        });
    }

    setDifficulty(difficulty) {
        if (this.difficulty === difficulty) return;
        
        this.difficulty = difficulty;
        this.config = DIFFICULTIES[difficulty];
        this.minesRemaining = this.config.mines;
        this.totalCells = this.config.rows * this.config.cols;
        this.cellsToReveal = this.totalCells - this.config.mines;
        
        // Update active button
        this.difficultyContainer.querySelectorAll('.difficulty-btn').forEach(btn => {
            const isActive = btn.dataset.difficulty === difficulty;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive);
        });
        
        this.newGame();
    }

    // ========================================================================
    // GAME INITIALIZATION
    // ========================================================================

    newGame() {
        // Reset game state
        this.gameState = 'playing';
        this.timer = 0;
        this.firstClick = true;
        this.revealedCount = 0;
        this.flaggedCount = 0;
        this.minesRemaining = this.config.mines;
        
        // Clear timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        // Reset UI
        this.updateTimer();
        this.updateMineCount();
        this.smileyElement.textContent = '😊';
        this.smileyElement.classList.remove('dead', 'won');
        this.hideModals();
        
        // Create and render board
        this.createBoard();
        this.renderBoard();
    }

    createBoard() {
        this.board = [];
        for (let row = 0; row < this.config.rows; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.config.cols; col++) {
                this.board[row][col] = {
                    type: CELL_TYPES.EMPTY,
                    state: CELL_STATES.HIDDEN,
                    row,
                    col,
                    adjacentMines: 0
                };
            }
        }
    }

    placeMines(excludeRow, excludeCol) {
        const totalCells = this.config.rows * this.config.cols;
        const minePositions = new Set();
        
        // Generate mine positions, excluding first click area
        while (minePositions.size < this.config.mines) {
            const pos = Math.floor(Math.random() * totalCells);
            const row = Math.floor(pos / this.config.cols);
            const col = pos % this.config.cols;
            
            // Don't place mine on first click or adjacent cells
            if (Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1) {
                continue;
            }
            
            minePositions.add(pos);
        }

        // Place mines
        minePositions.forEach(pos => {
            const row = Math.floor(pos / this.config.cols);
            const col = pos % this.config.cols;
            this.board[row][col].type = CELL_TYPES.MINE;
        });

        // Calculate adjacent mine counts
        this.calculateAdjacentMines();
    }

    calculateAdjacentMines() {
        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                if (this.board[row][col].type === CELL_TYPES.MINE) continue;
                
                let count = 0;
                for (const [dr, dc] of DIRECTIONS) {
                    const nr = row + dr;
                    const nc = col + dc;
                    if (nr >= 0 && nr < this.config.rows && nc >= 0 && nc < this.config.cols) {
                        if (this.board[nr][nc].type === CELL_TYPES.MINE) {
                            count++;
                        }
                    }
                }
                this.board[row][col].adjacentMines = count;
            }
        }
    }

    // ========================================================================
    // RENDERING
    // ========================================================================

    renderBoard() {
        this.boardElement.innerHTML = '';
        this.boardElement.style.gridTemplateColumns = `repeat(${this.config.cols}, var(--cell-size))`;
        this.boardElement.style.gridTemplateRows = `repeat(${this.config.rows}, var(--cell-size))`;

        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                const cell = this.board[row][col];
                const cellElement = this.createCellElement(cell);
                this.boardElement.appendChild(cellElement);
            }
        }
    }

    createCellElement(cell) {
        const cellElement = document.createElement('button');
        cellElement.className = 'cell';
        cellElement.dataset.row = cell.row;
        cellElement.dataset.col = cell.col;
        cellElement.setAttribute('role', 'gridcell');
        cellElement.setAttribute('tabindex', '0');
        cellElement.setAttribute('aria-label', this.getCellAriaLabel(cell));
        
        // Left click - reveal
        cellElement.addEventListener('click', (e) => {
            if (e.button === 0) { // Left click only
                this.handleCellClick(cell.row, cell.col);
            }
        });

        // Right click - flag
        cellElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handleCellRightClick(cell.row, cell.col);
        });

        // Keyboard support
        cellElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.handleCellClick(cell.row, cell.col);
            } else if (e.key === 'f' || e.key === 'F' || e.key === 'ContextMenu') {
                e.preventDefault();
                this.handleCellRightClick(cell.row, cell.col);
            }
        });

        this.updateCellElement(cellElement, cell);
        return cellElement;
    }

    getCellAriaLabel(cell) {
        if (cell.state === CELL_STATES.REVEALED) {
            if (cell.type === CELL_TYPES.MINE) {
                return `Celda ${cell.row + 1}, ${cell.col + 1}, mina, revelada`;
            }
            if (cell.adjacentMines > 0) {
                return `Celda ${cell.row + 1}, ${cell.col + 1}, ${cell.adjacentMines} minas adyacentes, revelada`;
            }
            return `Celda ${cell.row + 1}, ${cell.col + 1}, vacía, revelada`;
        }
        if (cell.state === CELL_STATES.FLAGGED) {
            return `Celda ${cell.row + 1}, ${cell.col + 1}, marcada con bandera`;
        }
        return `Celda ${cell.row + 1}, ${cell.col + 1}, oculta`;
    }

    updateCellElement(cellElement, cell) {
        // Remove all state classes
        cellElement.classList.remove('revealed', 'flagged', 'mine', 'wrong-flag');
        for (let i = 1; i <= 8; i++) {
            cellElement.classList.remove(`number-${i}`);
        }

        // Set content and classes based on state
        switch (cell.state) {
            case CELL_STATES.HIDDEN:
                cellElement.textContent = '';
                cellElement.setAttribute('aria-label', this.getCellAriaLabel(cell));
                break;

            case CELL_STATES.FLAGGED:
                cellElement.textContent = '🚩';
                cellElement.classList.add('flagged');
                cellElement.setAttribute('aria-label', this.getCellAriaLabel(cell));
                break;

            case CELL_STATES.REVEALED:
                cellElement.classList.add('revealed');
                cellElement.setAttribute('aria-label', this.getCellAriaLabel(cell));
                
                if (cell.type === CELL_TYPES.MINE) {
                    cellElement.textContent = '💣';
                    cellElement.classList.add('mine');
                } else if (cell.adjacentMines > 0) {
                    cellElement.textContent = cell.adjacentMines;
                    cellElement.classList.add(`number-${cell.adjacentMines}`);
                    cellElement.style.color = NUMBER_COLORS[cell.adjacentMines];
                } else {
                    cellElement.textContent = '';
                }
                break;
        }
    }

    // ========================================================================
    // GAME LOGIC
    // ========================================================================

    handleCellClick(row, col) {
        if (this.gameState !== 'playing') return;
        
        const cell = this.board[row][col];
        if (cell.state !== CELL_STATES.HIDDEN) return;

        // First click - place mines
        if (this.firstClick) {
            this.firstClick = false;
            this.placeMines(row, col);
            this.startTimer();
        }

        this.revealCell(row, col);
        this.checkWin();
    }

    handleCellRightClick(row, col) {
        if (this.gameState !== 'playing') return;
        
        const cell = this.board[row][col];
        if (cell.state === CELL_STATES.REVEALED) return;

        if (cell.state === CELL_STATES.HIDDEN) {
            // Place flag
            if (this.flaggedCount < this.config.mines) {
                cell.state = CELL_STATES.FLAGGED;
                this.flaggedCount++;
                this.minesRemaining--;
                this.updateMineCount();
            }
        } else if (cell.state === CELL_STATES.FLAGGED) {
            // Remove flag
            cell.state = CELL_STATES.HIDDEN;
            this.flaggedCount--;
            this.minesRemaining++;
            this.updateMineCount();
        }

        this.updateCellDisplay(row, col);
    }

    revealCell(row, col) {
        const cell = this.board[row][col];
        if (cell.state !== CELL_STATES.HIDDEN) return;

        cell.state = CELL_STATES.REVEALED;
        this.revealedCount++;
        this.updateCellDisplay(row, col);

        // If mine, game over
        if (cell.type === CELL_TYPES.MINE) {
            this.gameOver(row, col);
            return;
        }

        // If empty, reveal neighbors
        if (cell.adjacentMines === 0) {
            for (const [dr, dc] of DIRECTIONS) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < this.config.rows && nc >= 0 && nc < this.config.cols) {
                    this.revealCell(nr, nc);
                }
            }
        }
    }

    checkWin() {
        if (this.revealedCount === this.cellsToReveal) {
            this.gameWon();
        }
    }

    gameOver(clickedRow, clickedCol) {
        this.gameState = 'lost';
        this.stopTimer();
        this.smileyElement.textContent = '💀';
        this.smileyElement.classList.add('dead');

        // Reveal all mines
        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                const cell = this.board[row][col];
                if (cell.type === CELL_TYPES.MINE && cell.state !== CELL_STATES.FLAGGED) {
                    cell.state = CELL_STATES.REVEALED;
                    this.updateCellDisplay(row, col);
                }
                // Show wrong flags
                if (cell.state === CELL_STATES.FLAGGED && cell.type !== CELL_TYPES.MINE) {
                    this.showWrongFlag(row, col);
                }
            }
        }

        this.finalTimeLose.textContent = `Tiempo: ${this.formatTime(this.timer)}`;
        this.showModal(this.gameOverModal);
    }

    showWrongFlag(row, col) {
        const cellElement = this.getCellElement(row, col);
        if (cellElement) {
            cellElement.classList.add('wrong-flag');
            cellElement.textContent = '❌';
        }
    }

    gameWon() {
        this.gameState = 'won';
        this.stopTimer();
        this.smileyElement.textContent = '😎';
        this.smileyElement.classList.add('won');

        // Flag all remaining mines
        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                const cell = this.board[row][col];
                if (cell.type === CELL_TYPES.MINE && cell.state !== CELL_STATES.FLAGGED) {
                    cell.state = CELL_STATES.FLAGGED;
                    this.updateCellDisplay(row, col);
                }
            }
        }
        this.minesRemaining = 0;
        this.updateMineCount();

        this.finalTimeWin.textContent = `Tiempo: ${this.formatTime(this.timer)}`;
        this.showModal(this.winModal);
    }

    // ========================================================================
    // TIMER
    // ========================================================================

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.updateTimer();
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimer() {
        this.timerElement.textContent = this.formatTime(this.timer);
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins > 0) {
            return `${mins}:${secs.toString().padStart(2, '0')}`;
        }
        return `${secs}s`;
    }

    // ========================================================================
    // UI UPDATES
    // ========================================================================

    updateMineCount() {
        this.mineCountElement.textContent = this.minesRemaining.toString().padStart(3, '0');
    }

    updateCellDisplay(row, col) {
        const cellElement = this.getCellElement(row, col);
        if (cellElement) {
            this.updateCellElement(cellElement, this.board[row][col]);
        }
    }

    getCellElement(row, col) {
        return this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    }

    showModal(modal) {
        modal.classList.remove('hidden');
        // Focus the restart button for accessibility
        const button = modal.querySelector('button');
        if (button) {
            setTimeout(() => button.focus(), 100);
        }
    }

    hideModals() {
        this.gameOverModal.classList.add('hidden');
        this.winModal.classList.add('hidden');
    }

    // ========================================================================
    // KEYBOARD NAVIGATION
    // ========================================================================

    handleBoardKeydown(e) {
        if (this.gameState !== 'playing') return;

        const activeCell = document.activeElement;
        if (!activeCell.classList.contains('cell')) return;

        const row = parseInt(activeCell.dataset.row, 10);
        const col = parseInt(activeCell.dataset.col, 10);

        let newRow = row;
        let newCol = col;

        switch (e.key) {
            case 'ArrowUp':
                e.preventDefault();
                newRow = Math.max(0, row - 1);
                break;
            case 'ArrowDown':
                e.preventDefault();
                newRow = Math.min(this.config.rows - 1, row + 1);
                break;
            case 'ArrowLeft':
                e.preventDefault();
                newCol = Math.max(0, col - 1);
                break;
            case 'ArrowRight':
                e.preventDefault();
                newCol = Math.min(this.config.cols - 1, col + 1);
                break;
            default:
                return;
        }

        this.focusCell(newRow, newCol);
    }

    focusCell(row, col) {
        const cellElement = this.getCellElement(row, col);
        if (cellElement) {
            cellElement.focus();
        }
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.minesweeperGame = new MinesweeperGame();
});

// Handle visibility change to pause/resume timer
document.addEventListener('visibilitychange', () => {
    if (window.minesweeperGame && window.minesweeperGame.gameState === 'playing') {
        if (document.hidden) {
            window.minesweeperGame.stopTimer();
        } else {
            window.minesweeperGame.startTimer();
        }
    }
});

// Export for potential module usage
export { MinesweeperGame, DIFFICULTIES };