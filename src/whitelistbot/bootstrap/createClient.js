import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import { buildContainer } from '../config/container.js';

export function createClient({ database }) {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.DirectMessages
    ],
    partials: [Partials.Channel]
  });

  client.container = buildContainer({ client, database });
  client.commands = new Collection();
  client.buttons = new Collection();
  client.modals = new Collection();
  client.selects = new Collection();

  return client;
}
