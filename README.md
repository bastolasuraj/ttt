# Real-time Tic Tac Toe Game

A multiplayer Tic Tac Toe game with real-time WebSocket communication, built with PHP, JavaScript, and Node.js.

## Features

- Real-time multiplayer gameplay using WebSockets
- Room-based game system with unique room codes
- Leaderboard tracking wins
- Responsive web interface using Bulma CSS
- Fallback to polling if WebSocket connection fails
- MySQL database for game state persistence

## Technologies Used

- **Frontend**: HTML, CSS (Bulma), JavaScript
- **Backend**: PHP, Node.js
- **Database**: MySQL
- **Real-time Communication**: WebSockets (ws library)
- **Styling**: Bulma CSS framework

## Setup Instructions

### Prerequisites

- XAMPP (or similar LAMP/WAMP stack)
- Node.js (v14 or higher)
- MySQL database

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ttt
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Database Setup**
   - Create a MySQL database named `ttt`
   - Import the database schema (you'll need to create the necessary tables)
   - Update database credentials in `db.php`

4. **Configure Database Connection**
   - Edit `db.php` with your MySQL credentials
   - Edit `server.js` with matching database credentials

5. **Start the Services**
   
   **Start XAMPP/Apache** (for PHP files)
   
   **Start the WebSocket Server**
   ```bash
   node server.js
   ```

6. **Access the Game**
   - Open your browser and navigate to `http://localhost/ttt/`

## How to Play

1. **Create a New Game**: Click "New Game", enter your name, and get a room code
2. **Join a Game**: Click "Join Game", enter your name and the room code
3. **Play**: Take turns clicking on the grid to place your X or O
4. **Win Conditions**: Get three in a row (horizontal, vertical, or diagonal)

## File Structure

- `index.php` - Main game interface
- `server.js` - WebSocket server for real-time communication
- `script.js` - Client-side JavaScript
- `style.css` - Custom styles
- `db.php` - Database connection configuration
- `create_game.php` - API endpoint for creating new games
- `join_game.php` - API endpoint for joining games
- `make_move.php` - API endpoint for making moves
- `get_game_state.php` - API endpoint for getting current game state
- `reset_game.php` - API endpoint for resetting games
- `completed_games.sql` - SQL for completed games table

## WebSocket Communication

The game uses WebSocket messages for real-time updates:

- **Join Game**: `{ type: 'join', gameId: number, username: string, symbol: 'x'|'o' }`
- **Make Move**: `{ type: 'move', gameId: number, symbol: 'x'|'o', position: 0-8 }`
- **Game Update**: `{ type: 'update', moves: [...], status: string, winner: string|null }`

## Troubleshooting

- **WebSocket Connection Issues**: Check if Node.js server is running on port 8080
- **Database Errors**: Verify MySQL is running and credentials are correct
- **Game State Issues**: Check browser console for JavaScript errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.