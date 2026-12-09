import { safeReply } from '../../utils/respond.js';
import { config } from '../../config/index.js';
import { buildStatusEmbed } from '../../modules/status/statusHelpers.js';

async function broadcast(client, embed) {
  for (const channelId of config.status.broadcastChannels) {
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (channel?.isTextBased()) {
      await channel.send({ content: '@everyone', embeds: [embed] }).catch(() => null);
    }
  }
}

export default {
  id: 'maintenance',
  async execute({ client, interaction }) {
    const embed = buildStatusEmbed({ state: 'maintenance', actorTag: interaction.user.tag });
    await broadcast(client, embed, interaction.guild);
    await safeReply(interaction, { content: 'Broadcasted: SERVER MAINTENANCE', ephemeral: true });
  }
};
