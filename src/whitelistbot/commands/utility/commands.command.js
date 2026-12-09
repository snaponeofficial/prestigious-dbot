import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';

export default {
  data: new SlashCommandBuilder().setName('commands').setDescription('List available commands and features.'),
  async execute({ client, interaction }) {
    const embed = new EmbedBuilder()
      .setColor(0x3b82f6)
      .setTitle('Commands & Features')
      .addFields(
        {
          name: 'Whitelist',
          value:
            'Use `/whitelist` to apply; staff manage via `/whitelist-admin`.',
          inline: false
        },
        {
          name: 'Moderation',
          value:
            '- `/mod ban <user> [reason] [delete_days]`\n' +
            '- `/mod kick <user> [reason]`\n' +
            '- `/mod timeout <user> <minutes> [reason]`\n' +
            '- `/mod clear <count> [channel]`\n' +
            '- `/mod slowmode <seconds> [channel]`',
          inline: false
        },
        {
          name: 'Utility',
          value:
            '- `/ping` latency\n' +
            '- `/userinfo [user]` details & roles\n' +
            '- `/commands` this list\n' +
            '- `/botinfo` bot metadata',
          inline: false
        }
      );

    await safeReply(interaction, { embeds: [embed] });
  }
};
