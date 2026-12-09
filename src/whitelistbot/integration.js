import { initializeDatabase } from './database/mysql.js';
import { buildContainer } from './config/container.js';
import { loadCommands } from './handlers/commandHandler.js';
import { loadComponents } from './handlers/componentHandler.js';
import { loadEvents } from './handlers/eventHandler.js';
import { logger } from './logger/index.js';

/**
 * Installs the complete whitelist bot on an existing discord.js client.
 * The caller remains responsible for registering commands and logging in.
 */
export async function installWhitelistBot(client, sharedDatabase) {
  if (!sharedDatabase) throw new Error('A shared MySQL pool is required for whitelist integration.');
  const database = await initializeDatabase(sharedDatabase);

  client.container = buildContainer({ client, database });
  client.container.commands = await loadCommands();
  client.container.components = await loadComponents();

  await loadEvents(client);
  logger.info('integration', 'Whitelist, ticket, welcome, status, moderation, and utility features loaded.');

  return {
    commands: [...client.container.commands.values()].map((command) => command.data),
    database
  };
}
