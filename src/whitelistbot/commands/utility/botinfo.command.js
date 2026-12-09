import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';

export default {
  data: new SlashCommandBuilder().setName('botinfo').setDescription('Show bot info and available commands.'),
  async execute({ client, interaction }) {
    const embed = new EmbedBuilder()
      .setColor(0x22c55e)
      .setTitle('Bot Information')
      .setDescription('Whitelist-first review flow with voucher acceptance and built-in moderation utilities.')
      .addFields(
        { name: 'User', value: client.user.tag, inline: true },
        { name: 'Guild', value: interaction.guild.name, inline: true },
        { name: 'Latency', value: `${client.ws.ping} ms`, inline: true },
        { name: 'Developer', value: 'NIPROSOFT', inline: true }
      )
      .setFooter({ text: 'Moderation + Whitelist Bot' });

    await safeReply(interaction, { embeds: [embed] });
  }
};
