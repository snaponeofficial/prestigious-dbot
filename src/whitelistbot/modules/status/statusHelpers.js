import { EmbedBuilder } from 'discord.js';
import { config } from '../../config/index.js';
import { withEmbedDefaults } from '../../utils/embeds.js';

const COLORS = {
  up: 0x22c55e,
  maintenance: 0xf97316,
  restart: 0xfacc15
};

export function buildStatusEmbed({ state, actorTag }) {
  const embed = withEmbedDefaults(new EmbedBuilder());
  const color = COLORS[state] ?? config.embeds.color ?? '#0ea5e9';
  const title =
    state === 'up'
      ? 'SERVER IS UP'
      : state === 'maintenance'
        ? 'SERVER MAINTENANCE'
        : state === 'restart'
          ? 'QUICK RESTART'
          : 'SERVER STATUS';

  const blurb =
    state === 'up'
      ? 'The server is live and ready. Jump in!'
      : state === 'maintenance'
        ? 'Scheduled/unscheduled maintenance is in progress. Please wait for further updates.'
        : state === 'restart'
          ? 'A quick restart is underway. Expect a brief disconnect while we come back up.'
          : '';

  embed
    .setColor(color)
    .setTitle(title)
    .setDescription(`${blurb}\n\nUpdated by **${actorTag}**`)
    .setTimestamp();

  if (config.embeds.logoUrl) {
    embed.setThumbnail(config.embeds.logoUrl);
  }

  return embed;
}
