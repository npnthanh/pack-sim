-- Pack Dynasty: toàn bộ dữ liệu game (MariaDB 10.4+ / MySQL 8+).

-- ---------- Dữ liệu gốc ----------
CREATE TABLE game_settings (
  name VARCHAR(40) NOT NULL PRIMARY KEY,
  value DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rarities (
  id VARCHAR(16) NOT NULL PRIMARY KEY,
  tier TINYINT UNSIGNED NOT NULL UNIQUE,
  label VARCHAR(40) NOT NULL,
  class_name VARCHAR(40) NOT NULL,
  stars TINYINT UNSIGNED NOT NULL,
  short_label VARCHAR(4) NOT NULL,
  season_badge VARCHAR(30) NOT NULL,
  rating_bonus TINYINT NOT NULL,
  value_multiplier DOUBLE NOT NULL,
  ask_multiplier DOUBLE NOT NULL,
  ai_buy_chance DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE nations (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  code VARCHAR(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE clubs (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  market_modifier DOUBLE NOT NULL DEFAULT -0.1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE players (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  wiki_title VARCHAR(160) NOT NULL,
  nation_id SMALLINT UNSIGNED NOT NULL,
  club_id SMALLINT UNSIGNED NOT NULL,
  position VARCHAR(4) NOT NULL,
  base_overall TINYINT UNSIGNED NOT NULL,
  pull_weight DOUBLE NOT NULL,
  value_factor DOUBLE NOT NULL,
  fan_boost DOUBLE NOT NULL DEFAULT 0,
  is_icon TINYINT(1) NOT NULL DEFAULT 0,
  face VARCHAR(8) NOT NULL,
  aura VARCHAR(120) NOT NULL,
  photo_position VARCHAR(30) NOT NULL DEFAULT 'center 12%',
  photo_source_url VARCHAR(700) NULL,
  KEY idx_players_overall (base_overall),
  CONSTRAINT fk_players_nation FOREIGN KEY (nation_id) REFERENCES nations(id),
  CONSTRAINT fk_players_club FOREIGN KEY (club_id) REFERENCES clubs(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Ảnh đã tối ưu (WebP) nằm luôn trong SQL; hash dùng làm URL bất biến để cache vĩnh viễn.
CREATE TABLE player_images (
  player_id INT UNSIGNED NOT NULL,
  variant ENUM('card','thumb') NOT NULL,
  hash CHAR(16) NOT NULL,
  width SMALLINT UNSIGNED NOT NULL,
  height SMALLINT UNSIGNED NOT NULL,
  is_cutout TINYINT(1) NOT NULL DEFAULT 0,
  placeholder TEXT NULL,
  data MEDIUMBLOB NOT NULL,
  PRIMARY KEY (player_id, variant),
  KEY idx_images_hash (hash),
  CONSTRAINT fk_images_player FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE packs (
  id VARCHAR(24) NOT NULL PRIMARY KEY,
  sort_order TINYINT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  price BIGINT UNSIGNED NOT NULL,
  min_overall TINYINT UNSIGNED NOT NULL,
  max_overall TINYINT UNSIGNED NOT NULL,
  flair VARCHAR(255) NOT NULL,
  theme_class VARCHAR(40) NOT NULL,
  cards_per_pack TINYINT UNSIGNED NOT NULL,
  market_weight DOUBLE NOT NULL,
  value_multiplier DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pack_rarity_weights (
  pack_id VARCHAR(24) NOT NULL,
  rarity_id VARCHAR(16) NOT NULL,
  weight DOUBLE NOT NULL,
  PRIMARY KEY (pack_id, rarity_id),
  CONSTRAINT fk_weights_pack FOREIGN KEY (pack_id) REFERENCES packs(id) ON DELETE CASCADE,
  CONSTRAINT fk_weights_rarity FOREIGN KEY (rarity_id) REFERENCES rarities(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE craft_recipes (
  id VARCHAR(24) NOT NULL PRIMARY KEY,
  sort_order TINYINT UNSIGNED NOT NULL,
  from_rarity VARCHAR(16) NOT NULL,
  to_rarity VARCHAR(16) NOT NULL,
  need TINYINT UNSIGNED NOT NULL,
  fee BIGINT UNSIGNED NOT NULL,
  description VARCHAR(255) NOT NULL,
  CONSTRAINT fk_recipe_from FOREIGN KEY (from_rarity) REFERENCES rarities(id),
  CONSTRAINT fk_recipe_to FOREIGN KEY (to_rarity) REFERENCES rarities(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE craft_recipe_packs (
  recipe_id VARCHAR(24) NOT NULL,
  pack_id VARCHAR(24) NOT NULL,
  PRIMARY KEY (recipe_id, pack_id),
  CONSTRAINT fk_crp_recipe FOREIGN KEY (recipe_id) REFERENCES craft_recipes(id) ON DELETE CASCADE,
  CONSTRAINT fk_crp_pack FOREIGN KEY (pack_id) REFERENCES packs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE missions (
  id VARCHAR(24) NOT NULL PRIMARY KEY,
  sort_order TINYINT UNSIGNED NOT NULL,
  title VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  reward BIGINT UNSIGNED NOT NULL,
  target BIGINT UNSIGNED NOT NULL,
  metric VARCHAR(30) NOT NULL,
  format VARCHAR(12) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE market_sellers (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------- Người chơi ----------
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  club_name VARCHAR(60) NOT NULL,
  password_hash CHAR(128) CHARACTER SET ascii NOT NULL,
  password_salt CHAR(32) CHARACTER SET ascii NOT NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Chỉ lưu hash của token: lộ database cũng không chiếm được phiên đăng nhập.
CREATE TABLE user_sessions (
  token_hash CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY idx_sessions_expiry (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_states (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  money BIGINT NOT NULL,
  selected_pack_id VARCHAR(24) NOT NULL,
  message VARCHAR(400) NOT NULL DEFAULT '',
  sold_count INT UNSIGNED NOT NULL DEFAULT 0,
  opened_count INT UNSIGNED NOT NULL DEFAULT 0,
  crafted_count INT UNSIGNED NOT NULL DEFAULT 0,
  luck_meter TINYINT UNSIGNED NOT NULL DEFAULT 0,
  market_day INT UNSIGNED NOT NULL DEFAULT 1,
  last_tick_at BIGINT UNSIGNED NOT NULL DEFAULT 0,
  last_manual_at BIGINT UNSIGNED NOT NULL DEFAULT 0,
  daily_streak INT UNSIGNED NOT NULL DEFAULT 0,
  last_daily_on DATE NULL,
  CONSTRAINT chk_money CHECK (money >= 0),
  CONSTRAINT fk_states_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_cards (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  uid CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  user_id INT UNSIGNED NOT NULL,
  player_id INT UNSIGNED NOT NULL,
  rarity VARCHAR(16) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  serial VARCHAR(12) NOT NULL,
  value BIGINT UNSIGNED NOT NULL,
  ask_price BIGINT UNSIGNED NOT NULL DEFAULT 0,
  source VARCHAR(80) NOT NULL,
  listed TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_cards_user_listed (user_id, listed),
  KEY idx_cards_user_rarity (user_id, rarity, value),
  CONSTRAINT fk_cards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cards_player FOREIGN KEY (player_id) REFERENCES players(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mỗi người chơi có tối đa một pack trên Sân Khấu.
CREATE TABLE pack_openings (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  pack_id VARCHAR(24) NOT NULL,
  pack_price BIGINT UNSIGNED NOT NULL,
  revealed_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_openings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pack_opening_cards (
  user_id INT UNSIGNED NOT NULL,
  slot TINYINT UNSIGNED NOT NULL,
  uid CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  player_id INT UNSIGNED NOT NULL,
  rarity VARCHAR(16) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  serial VARCHAR(12) NOT NULL,
  value BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, slot),
  CONSTRAINT fk_oc_opening FOREIGN KEY (user_id) REFERENCES pack_openings(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_oc_player FOREIGN KEY (player_id) REFERENCES players(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE market_offers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  uid CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  user_id INT UNSIGNED NOT NULL,
  seller VARCHAR(80) NOT NULL,
  player_id INT UNSIGNED NOT NULL,
  rarity VARCHAR(16) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  serial VARCHAR(12) NOT NULL,
  value BIGINT UNSIGNED NOT NULL,
  ask_price BIGINT UNSIGNED NOT NULL,
  KEY idx_offers_user (user_id),
  CONSTRAINT fk_offers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_offers_player FOREIGN KEY (player_id) REFERENCES players(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_missions (
  user_id INT UNSIGNED NOT NULL,
  mission_id VARCHAR(24) NOT NULL,
  claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, mission_id),
  CONSTRAINT fk_um_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_um_mission FOREIGN KEY (mission_id) REFERENCES missions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Cầu thủ từng sở hữu (Album), vẫn giữ sau khi bán thẻ.
CREATE TABLE user_album (
  user_id INT UNSIGNED NOT NULL,
  player_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, player_id),
  CONSTRAINT fk_album_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_album_player FOREIGN KEY (player_id) REFERENCES players(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sổ cái: mọi thay đổi tiền đều có một dòng.
CREATE TABLE transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  kind VARCHAR(20) NOT NULL,
  amount BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  note VARCHAR(160) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_tx_user (user_id, id),
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
