const { Client, GatewayIntentBits, REST, Routes } = require("discord.js");
const config = require("./config");
const { JsonStore } = require("./core/store");
const { VipService } = require("./features/vip/service");
const { command, installVipFeature } = require("./features/vip");
const { startApi } = require("./api");

async function main() {
  const store = new JsonStore(config.paths.data);
  await store.load();
  const vipService = new VipService(store, config);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  });
  installVipFeature(client, vipService, config);

  const rest = new REST({ version: "10" }).setToken(config.discord.token);
  await rest.put(Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId), {
    body: [command.toJSON()],
  });
  await client.login(config.discord.token);
  console.log(`Discord bot logged in as ${client.user.tag}`);
  startApi(config, vipService);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
