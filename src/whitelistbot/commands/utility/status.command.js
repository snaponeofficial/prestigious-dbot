import { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } from 'discord.js';
import { assertStaff } from '../../modules/whitelist/utils/permissions.js';
import { safeReply } from '../../utils/respond.js';

export default {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Server status panel and actions.')
    .addSubcommand((sub) =>
      sub
        .setName('panel')
        .setDescription('Post the status control panel (staff only).')
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Channel to post the panel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    ),

  async execute({ interaction }) {
    assertStaff(interaction.member);
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    if (!channel?.isTextBased() || channel.isThread()) {
      return safeReply(interaction, { content: 'Select a text channel.', ephemeral: true });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('status:up').setLabel('SERVER IS UP').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('status:maintenance').setLabel('SERVER MAINTENANCE').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('status:restart').setLabel('QUICK RESTART').setStyle(ButtonStyle.Primary)
    );

    await channel.send({ content: 'Server status controls', components: [row] });
    await safeReply(interaction, { content: `Status panel posted in ${channel}.`, ephemeral: true });
  }
};
