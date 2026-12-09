CREATE DATABASE IF NOT EXISTS prestigious_vip
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE prestigious_vip;

-- Create a dedicated login separately after replacing the password:
-- CREATE USER IF NOT EXISTS 'prestigious_vip'@'127.0.0.1' IDENTIFIED BY 'CHANGE_THIS_PASSWORD';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON prestigious_vip.* TO 'prestigious_vip'@'127.0.0.1';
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
