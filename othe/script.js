// --- JavaScript 部分 ---

const SIZE = 8;
const EMPTY = 0;
const BLACK = 1; // 玩家 (糖果隊)
const WHITE = 2; // 電腦 (香料隊)

let board = [];
let currentPlayer = BLACK;
let isGameActive = false;
let validMovesMap = new Map();

// 取得 DOM 元素
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const blackScoreEl = document.getElementById('blackScore');
const whiteScoreEl = document.getElementById('whiteScore');
const restartBtn = document.getElementById('restartBtn');
const difficultySelect = document.getElementById('difficulty');

// 方向向量
const DIRS = [
    [-1,-1], [-1,0], [-1,1],
    [0,-1],          [0,1],
    [1,-1],  [1,0],  [1,1]
];

// 初始化遊戲
function initGame() {
    board = Array.from({length: SIZE}, () => Array(SIZE).fill(EMPTY));
    
    const m = SIZE / 2;
    board[m-1][m-1] = WHITE;
    board[m][m]     = WHITE;
    board[m-1][m]   = BLACK;
    board[m][m-1]   = BLACK;

    currentPlayer = BLACK;
    isGameActive = true;
    
    drawBoard();
    updateBoardUI();
    updateGameInfo();
}

function within(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

// 翻轉邏輯
function getFlips(r, c, player) {
    if (board[r][c] !== EMPTY) return [];

    const opponent = player === BLACK ? WHITE : BLACK;
    let toFlip = [];

    for (const [dr, dc] of DIRS) {
        let rr = r + dr;
        let cc = c + dc;
        let line = [];

        while (within(rr, cc) && board[rr][cc] === opponent) {
            line.push({r: rr, c: cc});
            rr += dr;
            cc += dc;
        }

        if (line.length > 0 && within(rr, cc) && board[rr][cc] === player) {
            toFlip = toFlip.concat(line);
        }
    }
    return toFlip;
}

function getValidMoves(player) {
    const moves = new Map();
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const flips = getFlips(r, c, player);
            if (flips.length > 0) {
                moves.set(`${r},${c}`, flips);
            }
        }
    }
    return moves;
}

function drawBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.r = r;
            cell.dataset.c = c;
            cell.onclick = () => handleUserClick(r, c);
            
            const piece = document.createElement('div');
            piece.className = 'piece';
            piece.style.display = 'none';
            
            const front = document.createElement('div');
            front.className = 'face front';
            const back = document.createElement('div');
            back.className = 'face back';

            piece.appendChild(front);
            piece.appendChild(back);
            cell.appendChild(piece);
            boardEl.appendChild(cell);
        }
    }
}

function updateBoardUI() {
    validMovesMap = getValidMoves(currentPlayer);

    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => {
        const r = parseInt(cell.dataset.r);
        const c = parseInt(cell.dataset.c);
        const val = board[r][c];
        const piece = cell.querySelector('.piece');

        // ... (這部分不用動：顯示棋子的邏輯) ...
        if (val !== EMPTY) {
            piece.style.display = 'block';
            piece.classList.remove('black', 'white');
            piece.classList.add(val === BLACK ? 'black' : 'white');
        } else {
            piece.style.display = 'none';
        }

        // --- 修改這裡 ---
        cell.classList.remove('possible');
        // 清除舊的數字，以免混淆
        cell.removeAttribute('data-count'); 

        const key = `${r},${c}`;
        if (currentPlayer === BLACK && isGameActive && validMovesMap.has(key)) {
            cell.classList.add('possible');
            
            // 算出可以翻轉幾顆
            const count = validMovesMap.get(key).length;
            
            // 把數字設定到 data-count 屬性上，讓 CSS 讀取
            cell.dataset.count = count; 
            
            // 提示文字保留
            cell.title = `發射愛心光波！可轉化 ${count} 個目標`;
        }
    });
    
    updateScore();
}
    

function updateGameInfo() {
    let statusText = "";
    if (currentPlayer === BLACK) {
        statusText = "輪到你了！快用糖果力量進攻！(玩家)";
        statusEl.style.color = "var(--ppg-pink)";
    } else {
        statusText = "魔人啾啾正在策劃陰謀... (電腦思考中)";
        statusEl.style.color = "var(--ppg-blue)";
    }
    statusEl.innerText = statusText;
    updateScore();
}

function updateScore() {
    let b = 0, w = 0;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === BLACK) b++;
        else if (board[r][c] === WHITE) w++;
    }
    blackScoreEl.innerText = b;
    whiteScoreEl.innerText = w;
}

async function handleUserClick(r, c) {
    if (!isGameActive || currentPlayer !== BLACK) return;

    const key = `${r},${c}`;
    if (validMovesMap.has(key)) {
        const flips = validMovesMap.get(key);
        
        await executeMove(r, c, BLACK, flips);

        currentPlayer = WHITE;
        updateGameInfo();
        updateBoardUI();

        setTimeout(handleComputerTurn, 800);
    }
}

async function executeMove(r, c, player, flips) {
    board[r][c] = player;
    const index = r * SIZE + c;
    const cell = boardEl.children[index];
    const piece = cell.querySelector('.piece');
    
    piece.style.display = 'block';
    piece.className = `piece ${player === BLACK ? 'black' : 'white'}`;

    for (const p of flips) {
        await new Promise(resolve => setTimeout(resolve, 100));
        board[p.r][p.c] = player;
        
        const pIndex = p.r * SIZE + p.c;
        const pCell = boardEl.children[pIndex];
        const pPiece = pCell.querySelector('.piece');
        pPiece.className = `piece ${player === BLACK ? 'black' : 'white'}`;
        
        updateScore();
    }
}

async function handleComputerTurn() {
    if (!isGameActive) return;

    const moves = getValidMoves(WHITE);
    
    if (moves.size === 0) {
        if (getValidMoves(BLACK).size === 0) {
            endGame();
        } else {
            alert("魔人啾啾卡住了！輪回糖果隊！");
            currentPlayer = BLACK;
            updateGameInfo();
            updateBoardUI();
        }
        return;
    }

    let bestMove = null;
    let bestScore = -Infinity;
    const difficulty = difficultySelect.value;
    const movesArray = Array.from(moves.entries());

    if (difficulty === 'basic') {
        const randomIdx = Math.floor(Math.random() * movesArray.length);
        const [key, flips] = movesArray[randomIdx];
        const [r, c] = key.split(',').map(Number);
        bestMove = { r, c, flips };
    } else {
        const weights = [
            [100, -20, 10, 5, 5, 10, -20, 100],
            [-20, -50, 1, 1, 1, 1, -50, -20],
            [10, 1, 5, 2, 2, 5, 1, 10],
            [5, 1, 2, 1, 1, 2, 1, 5],
            [5, 1, 2, 1, 1, 2, 1, 5],
            [10, 1, 5, 2, 2, 5, 1, 10],
            [-20, -50, 1, 1, 1, 1, -50, -20],
            [100, -20, 10, 5, 5, 10, -20, 100]
        ];

        for (const [key, flips] of movesArray) {
            const [r, c] = key.split(',').map(Number);
            let score = weights[r][c];
            score += flips.length;

            if (score > bestScore) {
                bestScore = score;
                bestMove = { r, c, flips };
            }
        }
    }

    await executeMove(bestMove.r, bestMove.c, WHITE, bestMove.flips);

    if (getValidMoves(BLACK).size === 0) {
        if (getValidMoves(WHITE).size === 0) {
            endGame();
        } else {
            alert("糖果隊被困住了！魔人啾啾繼續進攻！");
            setTimeout(handleComputerTurn, 1000);
        }
    } else {
        currentPlayer = BLACK;
        updateGameInfo();
        updateBoardUI();
    }
}

function endGame() {
    isGameActive = false;
    let b = parseInt(blackScoreEl.innerText);
    let w = parseInt(whiteScoreEl.innerText);
    let msg = b > w ? "太棒了！糖果隊拯救了小鎮村！(黑棋獲勝)" : (w > b ? "糟糕！魔人啾啾佔領了小鎮村！(白棋獲勝)" : "平手！小鎮村暫時恢復和平。");
    statusEl.innerText = `遊戲結束: ${msg}`;
    alert(msg);
}

restartBtn.addEventListener('click', initGame);

// 啟動遊戲
initGame();