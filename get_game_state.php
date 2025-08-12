<?php
// get_game_state.php
header('Content-Type: application/json');
require 'db.php';

$game_id = isset($_GET['game_id']) ? (int) $_GET['game_id'] : 0;
if ($game_id < 1) {
    echo json_encode(['success'=>false,'message'=>'Game ID is required']);
    exit;
}

$stmt = $pdo->prepare("
    SELECT position, symbol
      FROM moves
     WHERE game_id = ?
  ORDER BY id ASC
");
$stmt->execute([$game_id]);
$moves = $stmt->fetchAll();

$board = array_fill(0, 9, null);
foreach ($moves as $m) {
    $board[$m['position']] = $m['symbol'];
}

$stmt = $pdo->prepare("
    SELECT player_x, player_o, current_turn
         , winner AS stored_winner
      FROM games
     WHERE id = ?
");
$stmt->execute([$game_id]);
$game = $stmt->fetch();

$winning_combos = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
];

$winner = null;
foreach ($winning_combos as $c) {
    if (
        $board[$c[0]] &&
        $board[$c[0]] === $board[$c[1]] &&
        $board[$c[0]] === $board[$c[2]]
    ) {
        $sym = $board[$c[0]];
        $winner = $sym === 'x' ? $game['player_x'] : $game['player_o'];
        break;
    }
}

// Determine how many positions have been filled and whether this game is a draw
$filled  = count(array_filter($board, fn($v) => $v !== null));
$is_draw = !$winner && $filled === 9;

/*
 * Status calculation
 *
 * Previously the game reported "Waiting for opponent…" whenever there were
 * zero moves.  That caused confusion when both players had joined but
 * nobody had played yet—the UI kept showing "Waiting for opponent…" until
 * the first move was made.  Instead, show "Waiting for opponent…" only
 * if the second player (player_o) is not yet assigned.  Otherwise show
 * whose turn it is based on the current_turn column.
 */
if (!$game['player_o']) {
    // The host created the room but nobody else has joined yet.
    $status = 'Waiting for opponent…';
} elseif ($winner) {
    $status = "Winner: $winner";
} elseif ($is_draw) {
    $status = 'Draw!';
} else {
    // Show the current player's name, defaulting to the symbol if no name exists
    $turnSymbol = $game['current_turn'];
    $turnName   = ($turnSymbol === 'x')
        ? ($game['player_x'] ?: strtoupper($turnSymbol))
        : ($game['player_o'] ?: strtoupper($turnSymbol));
    $status = "Turn: $turnName";
}

echo json_encode([
    'success' => true,
    'moves'   => $moves,
    'status'  => $status,
    'winner'  => ($winner && $filled >= 5) ? $winner : null,
]);
