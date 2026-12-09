import { Events } from 'discord.js';
import { logger } from '../logger/index.js';
import { startPresenceUpdater } from '../modules/status/presenceUpdater.js';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    logger.info('discord', `Logged in as ${client.user.tag}.`);
    startPresenceUpdater(client);
  }
};
