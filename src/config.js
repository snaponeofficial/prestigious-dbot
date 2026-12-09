const path = require("node:path");
require("dotenv").config();

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function optional(name, fallback = "") {
  return process.env[name]?.trim() || fallback;
}

function httpUrl(name, fallback) {
  const value = optional(name, fallback).replace(/\/$/, "");
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a complete URL beginning with http:// or https://`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${name} must begin with http:// or https://`);
  }
  return value;
}

const root = path.resolve(__dirname, "..");

module.exports = {
  root,
  discord: {
    token: required("DISCORD_TOKEN"),
    clientId: required("DISCORD_CLIENT_ID"),
    guildId: required("DISCORD_GUILD_ID"),
    categoryId: optional("VIP_CATEGORY_ID"),
    staffRoleId: required("VIP_STAFF_ROLE_ID"),
    resultsChannelId: required("VIP_RESULTS_CHANNEL_ID"),
    syncIntervalMs: Math.max(15, Number(optional("VIP_SYNC_INTERVAL_SECONDS", "60"))) * 1000,
    reminderIntervalMs: Math.max(5, Number(optional("VIP_REMINDER_INTERVAL_MINUTES", "60"))) * 60 * 1000,
    roleGraceMs: Math.max(0, Number(optional("VIP_GRACE_PERIOD_HOURS", "24"))) * 60 * 60 * 1000,
    roleIds: {
      bronze: required("VIP_BRONZE_ROLE_ID"),
      gold: required("VIP_GOLD_ROLE_ID"),
      platinum: required("VIP_PLATINUM_ROLE_ID"),
    },
  },
  storage: {
    driver: optional("STORAGE_DRIVER", "mysql").toLowerCase(),
    mysql: {
      host: optional("DB_HOST", optional("MYSQL_HOST", "127.0.0.1")),
      port: Number(optional("DB_PORT", optional("MYSQL_PORT", "3306"))),
      user: optional("DB_USER", optional("MYSQL_USER")),
      password: optional("DB_PASSWORD", optional("MYSQL_PASSWORD")),
      database: optional("DB_NAME", optional("MYSQL_DATABASE")),
      connectionLimit: Number(optional("DB_CONNECTION_LIMIT", optional("MYSQL_CONNECTION_LIMIT", "10"))),
    },
  },
  api: {
    key: required("API_KEY"),
    port: Number(optional("PORT", "3100")),
    localOnly: optional("API_LOCAL_ONLY", "true").toLowerCase() === "true",
    publicBaseUrl: httpUrl("PUBLIC_BASE_URL", "http://127.0.0.1:3100"),
  },
  brand: {
    serverName: optional("SERVER_NAME", "Next Gen RP"),
    color: Number.parseInt(optional("BRAND_COLOR", "9B22D3"), 16),
    iconUrl: optional("BRAND_ICON_URL"),
    footer: optional("BRAND_FOOTER", "NextGenRP"),
  },
  paths: {
    data: path.join(root, "data", "store.json"),
    uploads: path.join(root, "uploads"),
  },
};
