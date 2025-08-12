<?php
// reset_game.php
header('Content-Type: application/json');
require 'db.php';

$game_id = (int) ($_POST['game_id'] ?? 0);
if ($game_id < 1) {
    echo json_encode(['success'=>false,'message'=>'Game ID is required']);
    exit;
}

// 1) delete all moves
$pdo->prepare("DELETE FROM moves WHERE game_id = ?")
    ->execute([$game_id]);

// 2) reset turn & clear winner
$pdo->prepare("
    UPDATE games
       SET current_turn = 'x',
           winner = NULL
     WHERE id = ?
")->execute([$game_id]);

echo json_encode(['success'=>true]);
