import { ActivityType } from 'discord.js';
import { fetchFiveMStatus } from './fivemStatus.js';
import { config } from '../../config/index.js';
import { logger } from '../../logger/index.js';

const INTERVAL_MS = 15_000;

export async function updatePresence(client, statusConfig = config.status, fetchStatus = fetchFiveMStatus) {
  try {
    const status = await fetchStatus(statusConfig.fivemStatusUrl);
    if (!status) return false;

    const label = statusConfig.fivemStatusName || status.hostname;
    const name = `[${status.players}/${status.maxPlayers}] on ${label}`;
    client.user.setPresence({
      status: 'online',
      activities: [{ name, type: ActivityType.Playing }]
    });
    return true;
  } catch (error) {
    logger.warn('presence', 'Failed to update FiveM status', { error: error.message });
    try {
      client.user.setPresence({
        status: 'online',
        activities: [{ name: 'Loading server status…', type: ActivityType.Playing }]
      });
    } catch (presenceError) {
      logger.warn('presence', 'Failed to set fallback Discord presence', { error: presenceError.message });
    }
    return false;
  }
}

export function startPresenceUpdater(client) {
  if (!config.status.fivemStatusUrl) return null;

  const run = () => updatePresence(client);
  void run();
  const timer = setInterval(run, INTERVAL_MS);
  timer.unref?.();
  return timer;
}
