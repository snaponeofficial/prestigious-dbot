import { ActivityType } from 'discord.js';
import { fetchFiveMStatus } from './fivemStatus.js';
import { config } from '../../config/index.js';
import { logger } from '../../logger/index.js';

const INTERVAL_MS = 15_000;

export function startPresenceUpdater(client) {
  if (!config.status.fivemStatusUrl) return;

  const run = async () => {
    try {
      const status = await fetchFiveMStatus(config.status.fivemStatusUrl);
      if (!status) return;

      const label = config.status.fivemStatusName || status.hostname;
      const name = `[${status.players}/${status.maxPlayers}] on ${label}`;
      await client.user.setPresence({
        status: 'online',
        activities: [{ name, type: ActivityType.Playing }]
      });
    } catch (error) {
      logger.warn('presence', 'Failed to update FiveM status', { error: error.message });
      await client.user.setPresence({
        status: 'online',
        activities: [{ name: 'Loading server status…', type: ActivityType.Playing }]
      }).catch(() => null);
    }
  };

  run(); // immediate sync on startup
  setInterval(run, INTERVAL_MS);
}
