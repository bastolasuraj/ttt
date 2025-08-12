<?php
// make_move.php
require 'db.php';

$game_id  = (int) ($_POST['game_id'] ?? 0);
$symbol   = $_POST['symbol'] ?? '';
$position = (int) ($_POST['position'] ?? -1);

$stmt = $pdo->prepare("SELECT current_turn, winner FROM games WHERE id = ?");
$stmt->execute([$game_id]);
$game = $stmt->fetch();

if ($game['winner']            ) exit;
if ($game['current_turn'] !== $symbol) exit;

$stmt = $pdo->prepare("
  SELECT COUNT(*) 
    FROM moves 
   WHERE game_id = ? AND position = ?
");
$stmt->execute([$game_id, $position]);
if ($stmt->fetchColumn() > 0) exit;

// insert and flip turn
$pdo->prepare("
  INSERT INTO moves (game_id, symbol, position)
  VALUES (?, ?, ?)
")->execute([$game_id, $symbol, $position]);

$pdo->prepare("
  UPDATE games 
     SET current_turn = ?
   WHERE id = ?
")->execute([$symbol === 'x' ? 'o' : 'x', $game_id]);

// check for a winner
$winning = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
foreach ($winning as $c) {
    $stmt = $pdo->prepare("
      SELECT COUNT(*) 
        FROM moves 
       WHERE game_id = ? 
         AND symbol = ? 
         AND position IN (?,?,?)
    ");
    $stmt->execute([$game_id, $symbol, $c[0], $c[1], $c[2]]);
    if ($stmt->fetchColumn() === 3) {
        // Record the winning symbol on the games table
        $pdo->prepare("UPDATE games SET winner = ? WHERE id = ?")
            ->execute([$symbol, $game_id]);
        // Also record a completed game for the leaderboard.  The winner column in
        // the games table stores only 'x' or 'o', so we look up the actual
        // player name here and insert it into a dedicated completed_games table.
        $winnerName = ($symbol === 'x') ? $game['player_x'] : $game['player_o'];
        if ($winnerName) {
            // The completed_games table must exist: CREATE TABLE completed_games
            // (id INT AUTO_INCREMENT PRIMARY KEY, player VARCHAR(100) NOT NULL,
            //  game_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
            $pdo->prepare(
                "INSERT INTO completed_games (player, game_id) VALUES (?, ?)"
            )->execute([$winnerName, $game_id]);
        }
        break;
    }
}
