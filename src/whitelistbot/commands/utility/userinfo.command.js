import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';
import { config } from '../../config/index.js';

function formatRoles(member) {
  return member.roles.cache
    .filter((r) => r.id !== member.guild.id)
    .sort((a, b) => b.position - a.position)
    .map((r) => r.toString())
    .join(' ') || 'None';
}

export default {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show user info.')
    .addUserOption((opt) => opt.setName('user').setDescription('User to inspect').setRequired(false)),

  async execute({ interaction }) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    const embed = new EmbedBuilder()
      .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
      .setColor(0x38bdf8)
      .addFields(
        { name: 'ID', value: user.id, inline: true },
        { name: 'Bot', value: String(user.bot), inline: true },
        { name: 'Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true }
      );

    if (member) {
      embed.addFields(
        { name: 'Joined', value: member.joinedAt ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>` : 'Unknown', inline: true },
        { name: 'Roles', value: formatRoles(member), inline: false }
      );
    }

    embed.setFooter({ text: interaction.guild.name });
    await safeReply(interaction, { embeds: [embed] });
  }
};
