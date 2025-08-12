<?php
// join_game.php
header('Content-Type: application/json');
require 'db.php';

$username = trim($_POST['username'] ?? '');
$code     = trim($_POST['room_code'] ?? '');

if (! $username) {
    echo json_encode(['success'=>false,'message'=>'Username is required']);
    exit;
}
if (! $code) {
    echo json_encode(['success'=>false,'message'=>'Room code is required']);
    exit;
}

$stmt = $pdo->prepare("SELECT id, player_o FROM games WHERE room_code = ?");
$stmt->execute([$code]);
$game = $stmt->fetch();

if (! $game) {
    echo json_encode(['success'=>false,'message'=>'Room not found']);
    exit;
}
if ($game['player_o'] !== null) {
    echo json_encode(['success'=>false,'message'=>'This room is already full']);
    exit;
}

// assign O
$pdo->prepare("UPDATE games SET player_o = ? WHERE id = ?")
    ->execute([$username, $game['id']]);

echo json_encode([
    'success' => true,
    'game_id' => $game['id'],
    'symbol'  => 'o'
]);
