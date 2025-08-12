// Simple WebSocket server for real‑time Tic‑Tac‑Toe
//
// This server listens for WebSocket connections on port 8080.  Clients must
// send a JSON message of the form:
//   { type: 'join', gameId: <number>, username: <string>, symbol: 'x'|'o' }
// to identify the game they’re participating in.  After joining, clients
// should send moves as:
//   { type: 'move', gameId: <number>, symbol: 'x'|'o', position: <0‑8> }
// The server writes moves to the MySQL database, flips the current_turn and
// determines if there is a winner or draw.  Updates are then broadcast to
// all clients in the same game as:
//   { type: 'update', moves: [...], status: '...', winner: <string|null> }
//
// To use this server you need to install the dependencies:
//   npm install ws mysql2
// Then run:
//   node server.js
//
// Note: This is a basic implementation and should be hardened for production
// use (authentication, error handling, etc.).

const WebSocket = require('ws');
const mysql = require('mysql2/promise');

// Database connection configuration.  Make sure these values match db.php
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'ttt',
  charset: 'utf8mb4'
};

// In‑memory map of gameId to Set of WebSocket connections
const gameRooms = new Map();

// Create a WebSocket server
const wss = new WebSocket.Server({ port: 8080 }, () => {
  console.log('WebSocket server listening on ws://localhost:8080');
});

// Utility: broadcast a message to all clients in the given game
function broadcast(gameId, data) {
  const clients = gameRooms.get(gameId);
  if (!clients) return;
  const json = JSON.stringify(data);
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(json);
    }
  }
}

// Fetch current game state (moves, status, winner) from DB
async function fetchGameState(conn, gameId) {
  // Get moves
  const [moves] = await conn.execute(
    'SELECT position, symbol FROM moves WHERE game_id = ? ORDER BY id ASC',
    [gameId]
  );
  const board = Array(9).fill(null);
  moves.forEach(m => {
    board[m.position] = m.symbol;
  });

  // Get game info
  const [[game]] = await conn.execute(
    'SELECT player_x, player_o, current_turn, winner FROM games WHERE id = ?',
    [gameId]
  );

  const winningCombos = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  let winnerName = null;
  for (const c of winningCombos) {
    if (board[c[0]] && board[c[0]] === board[c[1]] && board[c[0]] === board[c[2]]) {
      const sym = board[c[0]];
      winnerName = (sym === 'x') ? game.player_x : game.player_o;
      break;
    }
  }
  const filled = board.filter(v => v !== null).length;
  const isDraw = !winnerName && filled === 9;

  let status;
  if (!game.player_o) {
    status = 'Waiting for opponent…';
  } else if (winnerName) {
    status = 'Winner: ' + winnerName;
  } else if (isDraw) {
    status = 'Draw!';
  } else {
    const turnSymbol = game.current_turn;
    const turnName = (turnSymbol === 'x') ? (game.player_x || 'X') : (game.player_o || 'O');
    status = 'Turn: ' + turnName;
  }
  return { moves, status, winner: winnerName };
}

// Process messages from clients
wss.on('connection', (ws) => {
  let joinedGameId = null;
  ws.on('message', async (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === 'join') {
        joinedGameId = data.gameId;
        // Add client to room
        if (!gameRooms.has(joinedGameId)) {
          gameRooms.set(joinedGameId, new Set());
        }
        gameRooms.get(joinedGameId).add(ws);
        // Send the current state immediately
        const conn = await mysql.createConnection(dbConfig);
        const state = await fetchGameState(conn, joinedGameId);
        conn.end();
        ws.send(JSON.stringify({ type: 'update', ...state }));
      } else if (data.type === 'move') {
        // Write move to DB and flip turn
        const { gameId, symbol, position } = data;
        const conn = await mysql.createConnection(dbConfig);
        // Validate turn
        const [[game]] = await conn.execute(
          'SELECT current_turn, winner FROM games WHERE id = ?',
          [gameId]
        );
        if (game.winner) {
          // ignore moves after game over
          conn.end();
          return;
        }
        if (game.current_turn !== symbol) {
          conn.end();
          return;
        }
        // Check if position already taken
        const [[count]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM moves WHERE game_id = ? AND position = ?',
          [gameId, position]
        );
        if (count.cnt > 0) {
          conn.end();
          return;
        }
        // Insert move
        await conn.execute(
          'INSERT INTO moves (game_id, symbol, position) VALUES (?, ?, ?)',
          [gameId, symbol, position]
        );
        // Flip turn
        const nextSymbol = (symbol === 'x') ? 'o' : 'x';
        await conn.execute(
          'UPDATE games SET current_turn = ? WHERE id = ?',
          [nextSymbol, gameId]
        );
        // Determine winner and update if needed
        const state = await fetchGameState(conn, gameId);
        if (state.winner) {
          // update winner field with symbol in games table
          const winnerSymbol = (state.winner === (game.player_x || state.winner)) ? 'x' : 'o';
          await conn.execute(
            'UPDATE games SET winner = ? WHERE id = ?',
            [winnerSymbol, gameId]
          );
          // Insert into completed_games for scoreboard
          await conn.execute(
            'INSERT INTO completed_games (player, game_id) VALUES (?, ?)',
            [state.winner, gameId]
          );
        }
        conn.end();
        // Broadcast updated state to all clients in this game
        broadcast(gameId, { type: 'update', ...state });
      }
    } catch (e) {
      console.error('Error processing message', e);
    }
  });
  ws.on('close', () => {
    // Remove client from its room
    if (joinedGameId && gameRooms.has(joinedGameId)) {
      gameRooms.get(joinedGameId).delete(ws);
      if (gameRooms.get(joinedGameId).size === 0) {
        gameRooms.delete(joinedGameId);
      }
    }
  });
});