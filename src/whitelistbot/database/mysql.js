import { logger } from '../logger/index.js';

export async function initializeDatabase(pool) {
  if (!pool) throw new Error('A shared MySQL pool is required.');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS whitelist_applications (
      id VARCHAR(32) PRIMARY KEY,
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
      INDEX idx_whitelist_applicant (guild_id, applicant_id),
      INDEX idx_whitelist_status (guild_id, status)
    )
  `);

  // Backfill new column if the table already existed
  await pool.query(
    `ALTER TABLE whitelist_applications
     ADD COLUMN IF NOT EXISTS voucher_accepted TINYINT(1) NOT NULL DEFAULT 0`
  ).catch(() => null);

  logger.info('database', 'Unified MySQL schema ready on the shared connection pool.');
  return pool;
}
