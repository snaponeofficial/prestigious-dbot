import { EmbedBuilder } from 'discord.js';
import { logger } from '../../../logger/index.js';

export class WhitelistLogService {
  constructor(client, config) {
    this.client = client;
    this.config = config;
  }

  async logAction({ guild, title, description, fields = [] }) {
    logger.info('whitelist-log', title, { description, fields });

    const channelId = this.config.whitelist.logChannelId;
    if (!channelId) {
      return;
    }

    const channel = guild.channels.cache.get(channelId) ?? (await guild.channels.fetch(channelId).catch(() => null));
    if (!channel?.isTextBased()) {
      logger.warn('whitelist-log', 'Configured log channel was not found or is not text-based.');
      return;
    }

    const embed = new EmbedBuilder().setColor(0xf59e0b).setTitle(title).setDescription(description).addFields(fields).setTimestamp();
    await channel.send({ embeds: [embed] }).catch((error) => {
      logger.error('whitelist-log', 'Failed to send whitelist log message.', { error: error.message });
    });
  }
}
