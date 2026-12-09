import { logger } from '../logger/index.js';
import { startPresenceUpdater } from '../modules/status/presenceUpdater.js';

export default {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.info('discord', `Logged in as ${client.user.tag}.`);
    startPresenceUpdater(client);
  }
};
