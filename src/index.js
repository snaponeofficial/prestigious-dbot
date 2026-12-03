const { Client, GatewayIntentBits, REST, Routes } = require("discord.js");
const config = require("./config");
const { JsonStore } = require("./core/store");
const { MySqlStore } = require("./core/mysql-store");
const { VipService } = require("./features/vip/service");
const { command: vipCommand, installVipFeature } = require("./features/vip");
const { command: announcementCommand, installAnnouncementFeature } = require("./features/announcement");
const { startApi } = require("./api");

async function main() {
  if (!["json", "mysql"].includes(config.storage.driver)) {
    throw new Error("STORAGE_DRIVER must be either json or mysql");
  }
  const store = config.storage.driver === "mysql"
    ? new MySqlStore(config.storage.mysql)
    : new JsonStore(config.paths.data);
  await store.load();
  console.log(`VIP storage connected using ${config.storage.driver}.`);
  const vipService = new VipService(store, config);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  });
  installVipFeature(client, vipService, config);
  installAnnouncementFeature(client, config);

  const rest = new REST({ version: "10" }).setToken(config.discord.token);
  await rest.put(Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId), {
    body: [vipCommand.toJSON(), announcementCommand.toJSON()],
  });
  await client.login(config.discord.token);
  console.log(`Discord bot logged in as ${client.user.tag}`);
  startApi(config, vipService);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
