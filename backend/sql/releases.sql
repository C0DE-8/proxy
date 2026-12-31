CREATE TABLE IF NOT EXISTS release_pricing (
  id TINYINT UNSIGNED PRIMARY KEY,
  price INT UNSIGNED NOT NULL,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO release_pricing (id, price) VALUES (1, 700);

CREATE TABLE IF NOT EXISTS bank_releases (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id CHAR(36) NOT NULL UNIQUE,
  user_id INT UNSIGNED NOT NULL,
  username VARCHAR(255) NOT NULL,
  station_id BIGINT UNSIGNED NOT NULL,
  device VARCHAR(128) NOT NULL,
  slot_no INT UNSIGNED NOT NULL,
  battery VARCHAR(128) NOT NULL,
  price INT UNSIGNED NOT NULL,
  status ENUM('pending','released','failed','review') NOT NULL DEFAULT 'pending',
  active_slot VARCHAR(64) UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_by INT UNSIGNED NULL,
  resolved_at TIMESTAMP NULL,
  INDEX account_history (user_id, id),
  INDEX recent_slot (station_id, slot_no, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
