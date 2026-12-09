import { createClient } from './createClient.js';
import { initializeDatabase } from '../database/mysql.js';
import { loadCommands } from '../handlers/commandHandler.js';
import { loadComponents } from '../handlers/componentHandler.js';
import { loadEvents } from '../handlers/eventHandler.js';
import { env } from '../config/env.js';
import { logger } from '../logger/index.js';

export async function bootstrap() {
  const database = await initializeDatabase();
  const client = createClient({ database });

  client.container.commands = await loadCommands();
  client.container.components = await loadComponents();

  await loadEvents(client);
  await client.login(env.DISCORD_TOKEN);

  logger.info('bootstrap', 'Bot login successful.');
}
