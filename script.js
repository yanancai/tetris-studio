class TetrisGame {
    constructor() {
        // Canvas setup
        this.gameCanvas = document.getElementById('gameCanvas');
        this.gameCtx = this.gameCanvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        // Game constants
        this.BOARD_WIDTH = 10;
        this.BOARD_HEIGHT = 20;
        this.BLOCK_SIZE = 30;
        this.NEXT_BLOCK_SIZE = 20;
        
        // Game state
        this.board = [];
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.dropTime = 0;
        this.dropInterval = 1000; // 1 second
        this.lastTime = 0;
        this.gameOver = false;
        this.paused = false;
        
        // UI elements
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.linesElement = document.getElementById('lines');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.finalScoreElement = document.getElementById('finalScore');
        
        // Tetromino shapes
        this.shapes = {
            I: [
                [0,0,0,0],
                [1,1,1,1],
                [0,0,0,0],
                [0,0,0,0]
            ],
            J: [
                [1,0,0],
                [1,1,1],
                [0,0,0]
            ],
            L: [
                [0,0,1],
                [1,1,1],
                [0,0,0]
            ],
            O: [
                [1,1],
                [1,1]
            ],
            S: [
                [0,1,1],
                [1,1,0],
                [0,0,0]
            ],
            T: [
                [0,1,0],
                [1,1,1],
                [0,0,0]
            ],
            Z: [
                [1,1,0],
                [0,1,1],
                [0,0,0]
            ]
        };
        
        // Colors
        this.colors = {
            I: '#00f3ff',
            J: '#0040ff',
            L: '#ff8000',
            O: '#ffff00',
            S: '#00ff00',
            T: '#ff00ff',
            Z: '#ff0000',
            ghost: 'rgba(255, 255, 255, 0.2)'
        };
        
        this.init();
    }
    
    init() {
        this.initBoard();
        this.bindEvents();
        this.createParticles();
        this.render();
    }
    
    initBoard() {
        this.board = Array(this.BOARD_HEIGHT).fill().map(() => Array(this.BOARD_WIDTH).fill(0));
    }
    
    bindEvents() {
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.restartBtn.addEventListener('click', () => this.resetGame());
    }
    
    createParticles() {
        const container = document.querySelector('.studio-container');
        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.width = Math.random() * 4 + 2 + 'px';
            particle.style.height = particle.style.width;
            particle.style.backgroundColor = i % 2 === 0 ? '#00ff9f' : '#ff00ff';
            particle.style.animationDelay = Math.random() * 3 + 's';
            particle.style.animationDuration = (Math.random() * 3 + 2) + 's';
            container.appendChild(particle);
        }
    }
    
    handleKeyPress(e) {
        if (this.gameOver || this.paused) {
            if (e.code === 'KeyP') {
                this.togglePause();
            }
            return;
        }
        
        switch (e.code) {
            case 'ArrowLeft':
                e.preventDefault();
                this.movePiece(-1, 0);
                break;
            case 'ArrowRight':
                e.preventDefault();
                this.movePiece(1, 0);
                break;
            case 'ArrowDown':
                e.preventDefault();
                this.movePiece(0, 1);
                this.updateScore(1); // Soft drop bonus
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.rotatePiece();
                break;
            case 'Space':
                e.preventDefault();
                this.hardDrop();
                break;
            case 'KeyP':
                e.preventDefault();
                this.togglePause();
                break;
        }
    }
    
    getRandomPiece() {
        const shapes = Object.keys(this.shapes);
        const randomShape = shapes[Math.floor(Math.random() * shapes.length)];
        return {
            shape: this.shapes[randomShape],
            color: this.colors[randomShape],
            x: Math.floor((this.BOARD_WIDTH - this.shapes[randomShape][0].length) / 2),
            y: 0,
            type: randomShape
        };
    }
    
    spawnPiece() {
        if (!this.nextPiece) {
            this.nextPiece = this.getRandomPiece();
        }
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.getRandomPiece();
        
        // Check for game over
        if (this.collide(0, 0)) {
            this.endGame();
        }
    }
    
    collide(offsetX, offsetY, shape = this.currentPiece.shape) {
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    const newX = this.currentPiece.x + x + offsetX;
                    const newY = this.currentPiece.y + y + offsetY;
                    
                    if (newX < 0 || newX >= this.BOARD_WIDTH || newY >= this.BOARD_HEIGHT) {
                        return true;
                    }
                    if (newY >= 0 && this.board[newY][newX]) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    movePiece(offsetX, offsetY) {
        if (!this.collide(offsetX, offsetY)) {
            this.currentPiece.x += offsetX;
            this.currentPiece.y += offsetY;
            return true;
        }
        return false;
    }
    
    rotatePiece() {
        const rotated = this.rotateMatrix(this.currentPiece.shape);
        // Try wall kicks
        const kicks = [0, -1, 1, -2, 2];
        for (let kick of kicks) {
            if (!this.collide(kick, 0, rotated)) {
                this.currentPiece.shape = rotated;
                this.currentPiece.x += kick;
                return;
            }
        }
    }
    
    rotateMatrix(matrix) {
        const N = matrix.length;
        const rotated = Array(N).fill().map(() => Array(N).fill(0));
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                rotated[x][N - 1 - y] = matrix[y][x];
            }
        }
        return rotated;
    }
    
    hardDrop() {
        let rowsDropped = 0;
        while (this.movePiece(0, 1)) {
            rowsDropped++;
        }
        this.updateScore(rowsDropped * 2);
        this.placePiece();
    }
    
    placePiece() {
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.currentPiece.type;
                    }
                }
            }
        }
        this.clearLines();
        this.spawnPiece();
    }
    
    clearLines() {
        let linesCleared = 0;
        for (let y = this.BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(this.BOARD_WIDTH).fill(0));
                linesCleared++;
                y++; // Recheck this row
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.updateScore(this.getLineClearScore(linesCleared));
            this.updateLevel();
            this.linesElement.textContent = this.lines;
        }
    }
    
    getLineClearScore(lines) {
        const baseScores = [0, 40, 100, 300, 1200];
        return baseScores[lines] * this.level;
    }
    
    updateScore(points) {
        this.score += points;
        this.scoreElement.textContent = this.score;
    }
    
    updateLevel() {
        const newLevel = Math.floor(this.lines / 10) + 1;
        if (newLevel !== this.level) {
            this.level = newLevel;
            this.levelElement.textContent = this.level;
            // Increase speed
            this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
        }
    }
    
    startGame() {
        if (this.gameOver || (this.currentPiece && !this.paused)) {
            return;
        }
        if (!this.currentPiece) {
            this.spawnPiece();
        }
        this.paused = false;
        this.lastTime = 0;
        this.gameLoop(0);
        this.startBtn.textContent = 'RESTART';
    }
    
    togglePause() {
        this.paused = !this.paused;
        this.pauseBtn.textContent = this.paused ? 'RESUME' : 'PAUSE';
        if (!this.paused && !this.gameOver) {
            this.lastTime = 0;
            this.gameLoop(0);
        }
    }
    
    resetGame() {
        this.initBoard();
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.dropTime = 0;
        this.dropInterval = 1000;
        this.gameOver = false;
        this.paused = false;
        
        this.scoreElement.textContent = 0;
        this.levelElement.textContent = 1;
        this.linesElement.textContent = 0;
        this.startBtn.textContent = 'START GAME';
        this.pauseBtn.textContent = 'PAUSE';
        this.gameOverModal.style.display = 'none';
        
        this.lastTime = 0;
        this.render();
    }
    
    endGame() {
        this.gameOver = true;
        this.finalScoreElement.textContent = this.score;
        this.gameOverModal.style.display = 'flex';
    }
    
    gameLoop(time = 0) {
        if (this.gameOver || this.paused) {
            return;
        }
        
        const deltaTime = time - this.lastTime;
        this.lastTime = time;
        this.dropTime += deltaTime;
        
        if (this.dropTime > this.dropInterval) {
            if (!this.movePiece(0, 1)) {
                this.placePiece();
            }
            this.dropTime = 0;
        }
        
        this.render();
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    drawBlock(x, y, color, ctx = this.gameCtx, size = this.BLOCK_SIZE) {
        ctx.fillStyle = color;
        ctx.fillRect(x * size, y * size, size, size);
        
        // Add 3D effect
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * size, y * size, size, size);
        
        // Inner highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x * size, y * size, size, 2);
        ctx.fillRect(x * size, y * size, 2, size);
    }
    
    drawBoard() {
        // Clear canvas
        this.gameCtx.fillStyle = '#000';
        this.gameCtx.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);
        
        // Draw placed blocks
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    const color = this.colors[this.board[y][x]];
                    this.drawBlock(x, y, color);
                }
            }
        }
    }
    
    drawGhostPiece() {
        if (!this.currentPiece) return;
        
        let ghostY = this.currentPiece.y;
        while (!this.collide(0, ghostY - this.currentPiece.y + 1)) {
            ghostY++;
        }
        
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    this.drawBlock(this.currentPiece.x + x, ghostY + y, this.colors.ghost);
                }
            }
        }
    }
    
    drawCurrentPiece() {
        if (!this.currentPiece) return;
        
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    this.drawBlock(this.currentPiece.x + x, this.currentPiece.y + y, this.currentPiece.color);
                }
            }
        }
    }
    
    drawNextPiece() {
        this.nextCtx.fillStyle = '#000';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (!this.nextPiece) return;
        
        const shape = this.nextPiece.shape;
        const size = this.NEXT_BLOCK_SIZE;
        const offsetX = (this.nextCanvas.width - shape[0].length * size) / 2;
        const offsetY = (this.nextCanvas.height - shape.length * size) / 2;
        
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    this.nextCtx.fillStyle = this.nextPiece.color;
                    this.nextCtx.fillRect(offsetX + x * size, offsetY + y * size, size, size);
                    this.nextCtx.strokeStyle = '#ffffff';
                    this.nextCtx.lineWidth = 1;
                    this.nextCtx.strokeRect(offsetX + x * size, offsetY + y * size, size, size);
                }
            }
        }
    }
    
    render() {
        this.drawBoard();
        this.drawGhostPiece();
        this.drawCurrentPiece();
        this.drawNextPiece();
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new TetrisGame();
});