const fs = require("node:fs/promises");
const path = require("node:path");
require("dotenv").config();
const { MySqlStore } = require("../src/core/mysql-store");

function value(name, fallback = "") {
  return process.env[name]?.trim() || fallback;
}

async function main() {
  const source = path.resolve(__dirname, "..", "data", "store.json");
  const data = JSON.parse(await fs.readFile(source, "utf8"));
  const store = new MySqlStore({
    host: value("DB_HOST", "127.0.0.1"),
    port: Number(value("DB_PORT", "3306")),
    user: value("DB_USER"),
    password: value("DB_PASSWORD"),
    database: value("DB_NAME"),
    connectionLimit: Number(value("DB_CONNECTION_LIMIT", "5")),
  });
  await store.load();
  store.data = {
    subscriptions: { ...store.data.subscriptions, ...(data.subscriptions || {}) },
    sessions: { ...store.data.sessions, ...(data.sessions || {}) },
    subscriptionEvents: { ...store.data.subscriptionEvents, ...(data.subscriptionEvents || {}) },
  };
  await store.save();
  console.log(
    `Migrated ${Object.keys(store.data.subscriptions).length} subscription(s), ${Object.keys(store.data.sessions).length} session(s), and ${Object.keys(store.data.subscriptionEvents).length} event(s) to MySQL.`,
  );
  await store.pool.end();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
