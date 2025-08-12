let gameId = null;
let symbol = '';
let roomCode  = '';
let poll   = null;
let socket = null;      // WebSocket connection
let username = '';      // current player's name

function drawBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.pos = i;
        cell.addEventListener('click', () => makeMove(i));
        board.appendChild(cell);
    }
}

// Apply an update from the server (moves and status).  This helper is used
// both by the polling mechanism and by WebSocket updates.  It sets the
// cell text/content, updates the status bar, and handles game over
// prompts when a winner or draw is detected.  When a game ends the
// player is prompted to start a new one, which calls reset_game.php and
// clears the board.  The WebSocket will continue to deliver updates for
// the same gameId after reset.
function applyUpdate(data) {
    if (!data || !data.moves) return;
    data.moves.forEach(m => {
        const cell = document.querySelector(`[data-pos='${m.position}']`);
        if (cell) {
            cell.textContent = m.symbol.toUpperCase();
            cell.classList.add(m.symbol);
        }
    });
    document.getElementById('status').textContent = data.status;
    // If the game ended, prompt to play again
    if ((data.status && data.status.startsWith('Winner:')) || data.status === 'Draw!') {
        // Stop polling to avoid duplicate prompts
        if (poll) {
            clearInterval(poll);
            poll = null;
        }
        setTimeout(() => {
            const again = confirm(`${data.status}\nPlay again?`);
            if (again) {
                fetch('reset_game.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `game_id=${gameId}`
                })
                .then(r => r.json())
                .then(resp => {
                    if (resp.success) {
                        drawBoard();
                        document.getElementById('status').textContent = '';
                        // After resetting, request an updated state via WebSocket or polling
                        if (socket && socket.readyState === WebSocket.OPEN) {
                            // ask server to send us the new state by rejoining
                            socket.send(JSON.stringify({ type: 'join', gameId, username, symbol }));
                        } else if (!poll) {
                            poll = setInterval(updateGame, 100);
                        }
                    } else {
                        alert('Reset failed: ' + resp.message);
                    }
                });
            }
        }, 200);
    }
}

function startGame() {
    if (!gameId) return;

    // hide lobby + leaderboard…
    document.getElementById('btnNew').style.display = 'none';
    document.getElementById('btnOpen').style.display = 'none';
    document.getElementById('leaderboard').style.display = 'none';

    // show game area
    const gameArea = document.getElementById('game');
    gameArea.style.display = 'block';

    // display the room code
    document.getElementById('roomCodeDisplay').textContent =
        'Room Code: ' + roomCode;

    drawBoard();
    // If a previous poll was running, clear it
    if (poll) {
        clearInterval(poll);
        poll = null;
    }
    // Start with a short poll in case WebSocket is not available
    poll = setInterval(updateGame, 5000);
    // Connect to WebSocket server for real‑time updates
    if (!socket) {
        try {
            socket = new WebSocket('ws://localhost:8080');
            socket.addEventListener('open', () => {
                // join the game room
                socket.send(JSON.stringify({ type: 'join', gameId: gameId, username: username, symbol: symbol }));
            });
            socket.addEventListener('message', (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'update') {
                    applyUpdate(data);
                }
            });
            socket.addEventListener('close', () => {
                // fallback to polling if the socket closes
                if (!poll) {
                    poll = setInterval(updateGame, 100);
                }
            });
        } catch (e) {
            console.error('WebSocket error', e);
        }
    } else {
        // If socket exists, rejoin the room
        if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'join', gameId: gameId, username: username, symbol: symbol }));
        }
    }
}

// New Game
function createGameModal() {
    const name = document.getElementById('newName').value.trim();
    if (!name) return alert('Please enter your name');

    username = name;
    toggleModal('modalNew');
    fetch('create_game.php', {
        method:'POST',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:`username=${encodeURIComponent(name)}`
    })
        .then(r=>r.json())
        .then(data=> {
            if (!data.success) return alert(data.message);
            gameId   = data.game_id;
            symbol   = data.symbol;
            roomCode = data.room_code;   // <— capture it here
            alert('Game created! Code: ' + roomCode);
            startGame();
        });
}

// Join Game
function joinGameModal() {
    const name = document.getElementById('joinName').value.trim();
    const code = document.getElementById('joinCode').value.trim();
    if (!name || !code) return alert('Name and room code are required');

    username = name;
    toggleModal('modalJoin');
    fetch('join_game.php', {
        method:'POST',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:`username=${encodeURIComponent(name)}&room_code=${encodeURIComponent(code)}`
    })
        .then(r=>r.json())
        .then(data=> {
            if (!data.success) return alert(data.message);
            gameId   = data.game_id;
            symbol   = data.symbol;
            roomCode = code;            // <— use the code they entered
            startGame();
        });
}
function updateGame() {
    if (!gameId) return;
    fetch(`get_game_state.php?game_id=${gameId}`)
        .then(res => res.json())
        .then(data => {
            applyUpdate(data);
        });
}

function makeMove(pos) {
    if (!symbol) return;
    // Send via WebSocket for real‑time broadcast
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'move', gameId: gameId, symbol: symbol, position: pos }));
    }
    // Also perform a POST to make_move.php to persist to DB in case the
    // WebSocket server is unavailable.  The backend will validate turns.
    fetch('make_move.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `game_id=${gameId}&symbol=${symbol}&position=${pos}`
    });
}

function toggleModal(id) {
    document.getElementById(id).classList.toggle('is-active');
}



document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btnNew')
        .addEventListener('click', () => toggleModal('modalNew'));
    document.getElementById('btnOpen')
        .addEventListener('click', () => toggleModal('modalJoin'));
    document.querySelector('#modalNew .button.is-success')
        .addEventListener('click', createGameModal);
    document.querySelector('#modalJoin .button.is-info')
        .addEventListener('click', joinGameModal);
});
