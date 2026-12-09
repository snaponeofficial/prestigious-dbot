const { Client, GatewayIntentBits, Partials, REST, Routes } = require("discord.js");
const config = require("./config");
const { MySqlStore } = require("./core/mysql-store");
const { VipService } = require("./features/vip/service");
const { command: vipCommand, installVipFeature } = require("./features/vip");
const { command: announcementCommand, installAnnouncementFeature } = require("./features/announcement");
const { startApi } = require("./api");

async function main() {
  if (config.storage.driver !== "mysql") {
    throw new Error("The combined bot requires STORAGE_DRIVER=mysql so VIP and whitelist use one database.");
  }
  const store = new MySqlStore(config.storage.mysql);
  await store.load();
  console.log("VIP and whitelist storage connected to the unified MySQL database.");
  const vipService = new VipService(store, config);

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.DirectMessages,
      GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Channel],
  });
  installVipFeature(client, vipService, config);
  installAnnouncementFeature(client, config);

  const { installWhitelistBot } = await import("./whitelistbot/integration.js");
  const whitelist = await installWhitelistBot(client, store.pool);

  const commands = [vipCommand, announcementCommand, ...whitelist.commands];
  const commandNames = commands.map((command) => command.name);
  const duplicate = commandNames.find((name, index) => commandNames.indexOf(name) !== index);
  if (duplicate) throw new Error(`Duplicate slash command name: ${duplicate}`);

  const rest = new REST({ version: "10" }).setToken(config.discord.token);
  await rest.put(Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId), {
    body: commands.map((command) => command.toJSON()),
  });
  await client.login(config.discord.token);
  console.log(`Discord bot logged in as ${client.user.tag}`);
  startApi(config, vipService);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
