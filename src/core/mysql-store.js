const mysql = require("mysql2/promise");

const EMPTY = { subscriptions: {}, sessions: {}, subscriptionEvents: {} };

function parsePayload(value) {
  if (!value) return {};
  if (Buffer.isBuffer(value)) return JSON.parse(value.toString("utf8"));
  if (typeof value === "string") return JSON.parse(value);
  return value;
}

class MySqlStore {
  constructor(config) {
    if (!config.user || !config.database) {
      throw new Error("DB_USER and DB_NAME are required when STORAGE_DRIVER=mysql");
    }
    this.config = config;
    this.data = structuredClone(EMPTY);
    this.pool = null;
    this.writeQueue = Promise.resolve();
  }

  async connect() {
    if (this.pool) return;
    this.pool = mysql.createPool({
      host: this.config.host,
      port: this.config.port,
      user: this.config.user,
      password: this.config.password,
      database: this.config.database,
      waitForConnections: true,
      connectionLimit: this.config.connectionLimit,
      charset: "utf8mb4",
      timezone: "Z",
    });
  }

  async load() {
    await this.connect();
    try {
      const [[subscriptions], [sessions], [events]] = await Promise.all([
        this.pool.query("SELECT discord_id, payload FROM vip_subscriptions"),
        this.pool.query("SELECT channel_id, payload FROM vip_sessions"),
        this.pool.query("SELECT event_id, payload FROM vip_subscription_events ORDER BY created_at"),
      ]);
      const next = structuredClone(EMPTY);
      for (const row of subscriptions) next.subscriptions[row.discord_id] = parsePayload(row.payload);
      for (const row of sessions) next.sessions[row.channel_id] = parsePayload(row.payload);
      for (const row of events) next.subscriptionEvents[row.event_id] = parsePayload(row.payload);
      this.data = next;
    } catch (error) {
      if (error.code === "ER_NO_SUCH_TABLE") {
        throw new Error("MySQL tables are missing. Import db/install.sql before starting the bot.");
      }
      throw error;
    }
  }

  async refresh() {
    await this.writeQueue;
    await this.load();
  }

  async save() {
    this.writeQueue = this.writeQueue.then(async () => {
      await this.connect();
      const connection = await this.pool.getConnection();
      try {
        await connection.beginTransaction();

        for (const [discordId, subscription] of Object.entries(this.data.subscriptions)) {
          await connection.execute(
            `INSERT INTO vip_subscriptions (discord_id, tier, expires_at, payload)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE tier = VALUES(tier), expires_at = VALUES(expires_at), payload = VALUES(payload)`,
            [discordId, subscription.tier, new Date(subscription.expiresAt), JSON.stringify(subscription)],
          );
        }

        for (const [channelId, session] of Object.entries(this.data.sessions)) {
          await connection.execute(
            `INSERT INTO vip_sessions (channel_id, application_id, discord_id, status, expires_at, payload)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE application_id = VALUES(application_id), discord_id = VALUES(discord_id),
               status = VALUES(status), expires_at = VALUES(expires_at), payload = VALUES(payload)`,
            [
              channelId,
              session.applicationId || null,
              session.discordId,
              session.status,
              session.expiresAt ? new Date(session.expiresAt) : null,
              JSON.stringify(session),
            ],
          );
        }

        for (const [eventId, event] of Object.entries(this.data.subscriptionEvents || {})) {
          await connection.execute(
            `INSERT INTO vip_subscription_events
              (event_id, discord_id, event_type, tier_from, tier_to, previous_expires_at, new_expires_at, actor_id, payload, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
            [
              eventId,
              event.discordId,
              event.type,
              event.tierFrom || null,
              event.tierTo || null,
              event.previousExpiresAt ? new Date(event.previousExpiresAt) : null,
              event.newExpiresAt ? new Date(event.newExpiresAt) : null,
              event.actorId || null,
              JSON.stringify(event),
              new Date(event.createdAt),
            ],
          );
        }

        const [existingSubscriptions] = await connection.query("SELECT discord_id FROM vip_subscriptions");
        for (const row of existingSubscriptions) {
          if (!this.data.subscriptions[row.discord_id]) {
            await connection.execute("DELETE FROM vip_subscriptions WHERE discord_id = ?", [row.discord_id]);
          }
        }

        const [existingSessions] = await connection.query("SELECT channel_id FROM vip_sessions");
        for (const row of existingSessions) {
          if (!this.data.sessions[row.channel_id]) {
            await connection.execute("DELETE FROM vip_sessions WHERE channel_id = ?", [row.channel_id]);
          }
        }

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    });
    return this.writeQueue;
  }
}

module.exports = { MySqlStore };
