<?php
global$pdo; session_start();
require 'db.php';

// Fetch top players
// The original leaderboard counted winners directly from the game table.
// Since the winner is reset when a game is restarted, that approach lost
// historical data.  Instead, we accumulate results in a dedicated
// completed_games table, where each finished game inserts a row
// containing the winning player's name.  See make_move.php.
$stmt = $pdo->query(
    "SELECT player, COUNT(*) AS wins
       FROM completed_games
   GROUP BY player
   ORDER BY wins DESC
      LIMIT 5"
);
$leaders = $stmt->fetchAll();
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Tic Tac Toe</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bulma@0.9.4/css/bulma.min.css">
    <link rel="stylesheet" href="style.css">
</head>
<body>

<section class="hero is-fullheight is-dark">
    <div class="hero-body">
        <div class="container has-text-centered">
            <h1 class="title has-text-white mb-6">Tic Tac Toe</h1>
            <div class="buttons is-centered mb-6">
                <button id="btnNew"  class="button is-large is-success">New Game</button>
                <button id="btnOpen" class="button is-large is-info">Join Game</button>
            </div>
            <div id="leaderboard" class="box is-pulled-right">
                <p class="title is-6">Top Players</p>
                <ol>
                    <?php foreach($leaders as $row): ?>
                        <li><?= htmlspecialchars($row['player']) ?> (<?= $row['wins'] ?>)</li>
                    <?php endforeach; ?>
                </ol>
            </div>
            <!--
              Single game container.  We previously had two divs with the same
              id (#game) which led to duplicate boards being rendered and
              inconsistent styling.  Keep only one instance of #game and
              remove the duplicate to ensure the UI behaves predictably.
            -->
            <div id="game" class="box game-container" style="display:none; max-width:360px; margin:0 auto; color: white">
                <!-- room code will be displayed here -->
                <div id="roomCodeDisplay" class="room-code mb-4"></div>
                <div id="status"  class="status-bar mb-4"></div>
                <div id="board"   class="board-grid"></div>
            </div>
        </div>
    </div>
</section>

<!-- Create Modal -->
<div id="modalNew" class="modal">
    <div class="modal-background" onclick="toggleModal('modalNew')"></div>
    <div class="modal-card">
        <header class="modal-card-head">
            <p class="modal-card-title">Create New Game</p>
            <button class="delete" aria-label="close" onclick="toggleModal('modalNew')"></button>
        </header>
        <section class="modal-card-body">
            <div class="field">
                <label class="label">Your Name</label>
                <div class="control">
                    <input id="newName" class="input" type="text" placeholder="Enter name">
                </div>
            </div>
        </section>
        <footer class="modal-card-foot">
            <button class="button is-success">Start</button>
            <button class="button" onclick="toggleModal('modalNew')">Cancel</button>
        </footer>
    </div>
</div>

<!-- Join Modal -->
<div id="modalJoin" class="modal">
    <div class="modal-background" onclick="toggleModal('modalJoin')"></div>
    <div class="modal-card">
        <header class="modal-card-head">
            <p class="modal-card-title">Join Game</p>
            <button class="delete" aria-label="close" onclick="toggleModal('modalJoin')"></button>
        </header>
        <section class="modal-card-body">
            <div class="field">
                <label class="label">Your Name</label>
                <div class="control">
                    <input id="joinName" class="input" type="text" placeholder="Enter name">
                </div>
            </div>
            <div class="field">
                <label class="label">Room Code</label>
                <div class="control">
                    <input id="joinCode" class="input" type="text" placeholder="Enter code">
                </div>
            </div>
        </section>
        <footer class="modal-card-foot">
            <button class="button is-info">Join</button>
            <button class="button" onclick="toggleModal('modalJoin')">Cancel</button>
        </footer>
    </div>
</div>

<script src="script.js"></script>
</body>
</html>
