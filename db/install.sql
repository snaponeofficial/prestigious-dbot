-- Run this file against the single database named by DB_NAME.
-- Create that database and a dedicated login separately, then replace names below:
-- CREATE DATABASE IF NOT EXISTS prestigious_bot CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- CREATE USER IF NOT EXISTS 'prestigious_vip'@'127.0.0.1' IDENTIFIED BY 'CHANGE_THIS_PASSWORD';
-- GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER ON prestigious_bot.* TO 'prestigious_vip'@'127.0.0.1';
-- FLUSH PRIVILEGES;

CREATE TABLE IF NOT EXISTS vip_subscriptions (
  discord_id VARCHAR(32) NOT NULL,
  tier VARCHAR(20) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  payload JSON NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (discord_id),
  INDEX idx_vip_subscriptions_expires_at (expires_at),
  INDEX idx_vip_subscriptions_tier (tier)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vip_sessions (
  channel_id VARCHAR(32) NOT NULL,
  application_id CHAR(36) NULL,
  discord_id VARCHAR(32) NOT NULL,
  status VARCHAR(20) NOT NULL,
  expires_at DATETIME(3) NULL,
  payload JSON NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (channel_id),
  UNIQUE KEY uq_vip_sessions_application_id (application_id),
  INDEX idx_vip_sessions_discord_status (discord_id, status),
  INDEX idx_vip_sessions_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vip_subscription_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id CHAR(36) NOT NULL,
  discord_id VARCHAR(32) NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  tier_from VARCHAR(20) NULL,
  tier_to VARCHAR(20) NULL,
  previous_expires_at DATETIME(3) NULL,
  new_expires_at DATETIME(3) NULL,
  actor_id VARCHAR(32) NULL,
  payload JSON NOT NULL,
  created_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vip_subscription_events_event_id (event_id),
  INDEX idx_vip_subscription_events_member_time (discord_id, created_at),
  INDEX idx_vip_subscription_events_type_time (event_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS whitelist_applications (
  id VARCHAR(32) NOT NULL,
  guild_id VARCHAR(32) NOT NULL,
  applicant_id VARCHAR(32) NOT NULL,
  applicant_tag VARCHAR(64) NOT NULL,
  in_game_name VARCHAR(64) NOT NULL,
  extra_info TEXT NULL,
  voucher_id VARCHAR(32) NULL,
  voucher_accepted TINYINT(1) NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL,
  reviewer_id VARCHAR(32) NULL,
  reviewer_notes TEXT NULL,
  deny_reason TEXT NULL,
  message_id VARCHAR(32) NULL,
  channel_id VARCHAR(32) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  approved_at DATETIME NULL,
  denied_at DATETIME NULL,
  PRIMARY KEY (id),
  INDEX idx_whitelist_applicant (guild_id, applicant_id),
  INDEX idx_whitelist_status (guild_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
