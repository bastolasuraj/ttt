--
-- Table structure for table `completed_games`
--

CREATE TABLE `completed_games` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` varchar(100) NOT NULL,
  `game_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `game_id` (`game_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Note: this table stores a row for each completed game.  When a player wins
-- a Tic‑Tac‑Toe match, the winner’s name and the game_id are inserted.  The
-- leaderboard on index.php queries this table to compute win counts.