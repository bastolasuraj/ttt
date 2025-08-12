<?php
// create_game.php
header('Content-Type: application/json');
require 'db.php';

$username = trim($_POST['username'] ?? '');
if (! $username) {
    echo json_encode(['success' => false, 'message' => 'Your name is required']);
    exit;
}

// 1) generate a short, unique room code
$room_code = strtoupper(substr(md5(uniqid()), 0, 6));

// 2) insert a brand-new game (X always starts)
$stmt = $pdo->prepare("
    INSERT INTO games (room_code, player_x, current_turn)
    VALUES (?, ?, 'x')
");
$stmt->execute([$room_code, $username]);
$game_id = $pdo->lastInsertId();

// 3) return everything the client needs
echo json_encode([
    'success'   => true,
    'game_id'   => $game_id,
    'room_code' => $room_code,
    'symbol'    => 'x'
]);
