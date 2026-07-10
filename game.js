/**
 * Minesweeper Game - Complete Implementation
 * Modern ES6+ JavaScript with ES Modules
 * Features: Configurable difficulties, timer, flags, win/lose detection, animations
 */

// Game Configuration
const DIFFICULTIES = {
    beginner: { rows: 9, cols: 9, mines: 10, label: 'Principiante' },
    intermediate: { rows: 16, cols: 16, mines: 40, label: 'Intermedio' },
    expert: { rows: 16, cols: 30, mines: 99, label: 'Experto' }
};

// Cell States
const CellState = {
    HIDDEN: 'hidden',
    REVEALED: 'revealed',
    FLAGGED: 'flagged'
};

// Cell Types
const CellType = {
    EMPTY: 0,
    MINE: -1
};

// Number colors for revealed cells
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

// Game State
class MinesweeperGame {
    constructor() {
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
        
        // DOM Elements
        this.boardElement = document.getElementById('game-board');
        this.timerElement = document.querySelector('.timer');
        this.mineCountElement = document.querySelector('.mine-count');
        this.smileyElement = document.getElementById('smiley');
        this.gameOverMessage = document.getElementById('game-over-message');
        this.winMessage = document.getElementById('win-message');
        this.difficultyButtons = document.querySelectorAll('.difficulty-btn');
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.createDifficultyButtons();
        this.newGame();
    }

    bindEvents() {
        // Smiley face click - new game
        this.smileyElement.addEventListener('click', () => this.newGame());
        
        // Keyboard support for smiley
        this.smileyElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.newGame();
            }
        });

        // Difficulty buttons
        this.difficultyButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setDifficulty(e.target.dataset.difficulty));
        });

        // Game over / win message buttons
        document.getElementById('restart-game-over').addEventListener('click', () => this.newGame());
        document.getElementById('restart-win').addEventListener('click', () => this.newGame());

        // Keyboard support for messages
        document.getElementById('restart-game-over').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.newGame(); }
        });
        document.getElementById('restart-win').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.newGame(); }
        });

        // Context menu prevention for right-click on cells
        document.addEventListener('contextmenu', (e) => {
            if (e.target.classList.contains('cell')) {
                e.preventDefault();
            }
        });
    }

    createDifficultyButtons() {
        const container = document.querySelector('.difficulty-selector');
        if (!container) return;

        container.innerHTML = '';
        Object.entries(DIFFICULTIES).forEach(([key, config]) => {
            const btn = document.createElement('button');
            btn.className = `difficulty-btn ${key === this.difficulty ? 'active' : ''}`;
            btn.dataset.difficulty = key;
            btn.textContent = `${config.label} (${config.rows}×${config.cols}, ${config.mines} minas)`;
            btn.addEventListener('click', () => this.setDifficulty(key));
            container.appendChild(btn);
        });
        this.difficultyButtons = document.querySelectorAll('.difficulty-btn');
    }

    setDifficulty(difficulty) {
        if (this.difficulty === difficulty) return;
        
        this.difficulty = difficulty;
        this.config = DIFFICULTIES[difficulty];
        this.minesRemaining = this.config.mines;
        
        // Update active button
        this.difficultyButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
        });
        
        this.newGame();
    }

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
        this.hideMessages();
        
        // Create new board
        this.createBoard();
        this.renderBoard();
    }

    createBoard() {
        this.board = [];
        for (let row = 0; row < this.config.rows; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.config.cols; col++) {
                this.board[row][col] = {
                    type: CellType.EMPTY,
                    state: CellState.HIDDEN,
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
            this.board[row][col].type = CellType.MINE;
        });

        // Calculate adjacent mine counts
        this.calculateAdjacentMines();
    }

    calculateAdjacentMines() {
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],           [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];

        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                if (this.board[row][col].type === CellType.MINE) continue;
                
                let count = 0;
                for (const [dr, dc] of directions) {
                    const nr = row + dr;
                    const nc = col + dc;
                    if (nr >= 0 && nr < this.config.rows && nc >= 0 && nc < this.config.cols) {
                        if (this.board[nr][nc].type === CellType.MINE) {
                            count++;
                        }
                    }
                }
                this.board[row][col].adjacentMines = count;
            }
        }
    }

    renderBoard() {
        this.boardElement.innerHTML = '';
        this.boardElement.style.gridTemplateColumns = `repeat(${this.config.cols}, 40px)`;
        this.boardElement.style.gridTemplateRows = `repeat(${this.config.rows}, 40px)`;

        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                const cell = this.board[row][col];
                const cellElement = this.createCellElement(cell);
                this.boardElement.appendChild(cellElement);
            }
        }

        // Adjust cell size for responsive design
        this.adjustCellSize();
    }

    createCellElement(cell) {
        const cellElement = document.createElement('button');
        cellElement.className = 'cell';
        cellElement.dataset.row = cell.row;
        cellElement.dataset.col = cell.col;
        cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, oculta`);
        cellElement.setAttribute('role', 'button');
        cellElement.setAttribute('tabindex', '0');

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
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.focusCell(cell.row - 1, cell.col);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.focusCell(cell.row + 1, cell.col);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.focusCell(cell.row, cell.col - 1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.focusCell(cell.row, cell.col + 1);
            }
        });

        this.updateCellDisplay(cellElement, cell);
        return cellElement;
    }

    focusCell(row, col) {
        if (row >= 0 && row < this.config.rows && col >= 0 && col < this.config.cols) {
            const cellElement = this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            if (cellElement) {
                cellElement.focus();
            }
        }
    }

    updateCellDisplay(cellElement, cell) {
        // Clear previous classes
        cellElement.classList.remove('revealed', 'flagged', 'mine', 'number-1', 'number-2', 'number-3', 
                                     'number-4', 'number-5', 'number-6', 'number-7', 'number-8');
        cellElement.textContent = '';
        cellElement.style.color = '';

        switch (cell.state) {
            case CellState.HIDDEN:
                cellElement.classList.add('hidden-cell');
                cellElement.removeAttribute('aria-label');
                cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, oculta`);
                break;
                
            case CellState.FLAGGED:
                cellElement.classList.add('flagged');
                cellElement.textContent = '🚩';
                cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, marcada con bandera`);
                break;
                
            case CellState.REVEALED:
                cellElement.classList.add('revealed');
                cellElement.removeAttribute('aria-label');
                
                if (cell.type === CellType.MINE) {
                    cellElement.classList.add('mine');
                    cellElement.textContent = '💣';
                    cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, mina`);
                } else if (cell.adjacentMines > 0) {
                    cellElement.textContent = cell.adjacentMines;
                    cellElement.classList.add(`number-${cell.adjacentMines}`);
                    cellElement.style.color = NUMBER_COLORS[cell.adjacentMines];
                    cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, ${cell.adjacentMines} minas adyacentes`);
                } else {
                    cellElement.setAttribute('aria-label', `Celda ${cell.row + 1}, ${cell.col + 1}, vacía`);
                }
                break;
        }
    }

    handleCellClick(row, col) {
        if (this.gameState !== 'playing') return;
        
        const cell = this.board[row][col];
        if (cell.state === CellState.FLAGGED || cell.state === CellState.REVEALED) return;

        // First click - place mines
        if (this.firstClick) {
            this.firstClick = false;
            this.placeMines(row, col);
            this.startTimer();
        }

        this.revealCell(row, col);
        this.checkWinCondition();
    }

    handleCellRightClick(row, col) {
        if (this.gameState !== 'playing') return;
        
        const cell = this.board[row][col];
        if (cell.state === CellState.REVEALED) return;

        if (cell.state === CellState.HIDDEN) {
            if (this.flaggedCount < this.config.mines) {
                cell.state = CellState.FLAGGED;
                this.flaggedCount++;
                this.minesRemaining--;
            }
        } else if (cell.state === CellState.FLAGGED) {
            cell.state = CellState.HIDDEN;
            this.flaggedCount--;
            this.minesRemaining++;
        }

        this.updateMineCount();
        this.renderCell(row, col);
    }

    revealCell(row, col) {
        if (row < 0 || row >= this.config.rows || col < 0 || col >= this.config.cols) return;
        
        const cell = this.board[row][col];
        if (cell.state !== CellState.HIDDEN) return;

        cell.state = CellState.REVEALED;
        this.revealedCount++;
        this.renderCell(row, col);

        // Check for mine hit
        if (cell.type === CellType.MINE) {
            this.gameOver(false);
            return;
        }

        // If empty cell, reveal neighbors
        if (cell.adjacentMines === 0) {
            const directions = [
                [-1, -1], [-1, 0], [-1, 1],
                [0, -1],           [0, 1],
                [1, -1],  [1, 0],  [1, 1]
            ];

            for (const [dr, dc] of directions) {
                this.revealCell(row + dr, col + dc);
            }
        }
    }

    renderCell(row, col) {
        const cellElement = this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cellElement) {
            this.updateCellDisplay(cellElement, this.board[row][col]);
        }
    }

    revealAllMines() {
        for (let row = 0; row < this.config.rows; row++) {
            for (let col = 0; col < this.config.cols; col++) {
                const cell = this.board[row][col];
                if (cell.type === CellType.MINE) {
                    if (cell.state === CellState.FLAGGED) {
                        // Correctly flagged - show flag with check
                        cell.state = CellState.REVEALED;
                    } else if (cell.state === CellState.HIDDEN) {
                        // Missed mine
                        cell.state = CellState.REVEALED;
                    }
                    // Wrong flag - show X
                    else if (cell.state === CellState.FLAGGED && cell.type !== CellType.MINE) {
                        // This case handled in gameOver
                    }
                    this.renderCell(row, col);
                } else if (cell.state === CellState.FLAGGED) {
                    // Wrong flag
                    cellElement = this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                    if (cellElement) {
                        cellElement.classList.add('wrong-flag');
                        cellElement.textContent = '❌';
                    }
                }
            }
        }
    }

    checkWinCondition() {
        const totalNonMineCells = this.config.rows * this.config.cols - this.config.mines;
        if (this.revealedCount === totalNonMineCells) {
            this.gameOver(true);
        }
    }

    gameOver(won) {
        this.gameState = won ? 'won' : 'lost';
        this.stopTimer();
        
        if (won) {
            this.smileyElement.textContent = '😎';
            this.smileyElement.classList.add('won');
            this.showWinMessage();
        } else {
            this.smileyElement.textContent = '💀';
            this.smileyElement.classList.add('dead');
            this.revealAllMines();
            this.showGameOverMessage();
        }
    }

    showGameOverMessage() {
        this.gameOverMessage.classList.remove('hidden');
        this.gameOverMessage.style.display = 'block';
        document.getElementById('restart-game-over').focus();
    }

    showWinMessage() {
        this.winMessage.classList.remove('hidden');
        this.winMessage.style.display = 'block';
        document.getElementById('final-time').textContent = this.timer;
        document.getElementById('restart-win').focus();
    }

    hideMessages() {
        this.gameOverMessage.classList.add('hidden');
        this.gameOverMessage.style.display = 'none';
        this.winMessage.classList.add('hidden');
        this.winMessage.style.display = 'none';
    }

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
        this.timerElement.textContent = `Tiempo: ${this.timer}s`;
    }

    updateMineCount() {
        this.mineCountElement.textContent = `Minas: ${this.minesRemaining}`;
    }

    adjustCellSize() {
        const boardWidth = this.boardElement.offsetWidth;
        const maxCellSize = Math.min(40, Math.floor(boardWidth / this.config.cols));
        const cellSize = Math.max(25, maxCellSize);
        
        document.documentElement.style.setProperty('--cell-size', `${cellSize}px`);
        
        const cells = this.boardElement.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.style.fontSize = `${Math.max(12, cellSize * 0.35)}px`;
        });
    }
}

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Add message elements to HTML if not present
    if (!document.getElementById('game-over-message')) {
        const gameOverMessage = document.createElement('div');
        gameOverMessage.id = 'game-over-message';
        gameOverMessage.className = 'hidden';
        gameOverMessage.innerHTML = `
            <h2>💥 ¡Juego Terminado!</h2>
            <p>Has hecho clic en una mina.</p>
            <button id="restart-game-over" type="button">Jugar de nuevo</button>
        `;
        document.querySelector('.container').appendChild(gameOverMessage);
    }

    if (!document.getElementById('win-message')) {
        const winMessage = document.createElement('div');
        winMessage.id = 'win-message';
        winMessage.className = 'hidden';
        winMessage.innerHTML = `
            <h2>🎉 ¡Victoria!</h2>
            <p>¡Has encontrado todas las minas!</p>
            <p>Tiempo: <span id="final-time">0</span>s</p>
            <button id="restart-win" type="button">Jugar de nuevo</button>
        `;
        document.querySelector('.container').appendChild(winMessage);
    }

    // Add difficulty selector to HTML if not present
    if (!document.querySelector('.difficulty-selector')) {
        const difficultySelector = document.createElement('div');
        difficultySelector.className = 'difficulty-selector';
        document.querySelector('.game-info').after(difficultySelector);
    }

    // Add hidden cell style
    const style = document.createElement('style');
    style.textContent = `
        .cell.hidden-cell {
            background: #ecf0f1;
        }
        .cell.wrong-flag {
            background: #f39c12 !important;
        }
        .hidden { display: none !important; }
        #game-over-message, #win-message {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.9);
            color: white;
            padding: 40px;
            border-radius: 20px;
            text-align: center;
            min-width: 300px;
            z-index: 1000;
            display: none;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        #game-over-message h2, #win-message h2 {
            margin-bottom: 15px;
            font-size: 2rem;
        }
        #game-over-message p, #win-message p {
            margin-bottom: 20px;
            font-size: 1.2rem;
        }
        #game-over-message button, #win-message button {
            padding: 14px 32px;
            background: linear-gradient(135deg, #3498db, #2980b9);
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 1.1rem;
            font-weight: bold;
            cursor: pointer;
            transition: all 0.3s;
        }
        #game-over-message button:hover, #win-message button:hover {
            background: linear-gradient(135deg, #2980b9, #1f6391);
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(52, 152, 219, 0.4);
        }
        .difficulty-btn.active {
            background: linear-gradient(135deg, #3498db, #2980b9) !important;
            box-shadow: 0 5px 15px rgba(52, 152, 219, 0.4);
        }
        @media (max-width: 600px) {
            #game-over-message, #win-message {
                margin: 20px;
                min-width: auto;
                width: calc(100% - 40px);
            }
        }
    `;
    document.head.appendChild(style);

    // Initialize game
    window.minesweeperGame = new MinesweeperGame();
});

// Export for module usage
export { MinesweeperGame, DIFFICULTIES, CellState, CellType };