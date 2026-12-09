import {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ChannelType,
  EmbedBuilder
} from 'discord.js';
import { config } from '../../config/index.js';
import { assertStaff } from '../../modules/whitelist/utils/permissions.js';
import { safeReply } from '../../utils/respond.js';
import { withEmbedDefaults } from '../../utils/embeds.js';

export default {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Ticket controls')
    .addSubcommand((sub) =>
      sub
        .setName('panel')
        .setDescription('Post a ticket panel with category dropdown (staff only).')
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Channel to post panel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    ),

  async execute({ interaction }) {
    assertStaff(interaction.member);
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    if (!channel?.isTextBased() || channel.isThread()) {
      return safeReply(interaction, { content: 'Select a text channel.', ephemeral: true });
    }

    const seen = new Set();
    const categories = config.tickets.categories.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
    if (!categories.length) {
      return safeReply(interaction, { content: 'No ticket categories configured.', ephemeral: true });
    }

    const select = new StringSelectMenuBuilder()
      .setCustomId('ticket-open-select')
      .setPlaceholder('CHOOSE YOUR TICKET HERE')
      .addOptions(
        categories.map((cat) => ({
          label: cat.label.slice(0, 100),
          value: cat.id,
          description: (cat.description || '').slice(0, 100),
          emoji: cat.emoji || undefined
        }))
      );

    const row = new ActionRowBuilder().addComponents(select);

    const embed = withEmbedDefaults(new EmbedBuilder())
      .setTitle('Ticket Desk')
      .setDescription(
        categories
          .map(
            (c) => `${c.emoji ? `${c.emoji} ` : ''}**${c.label}** – ${c.description ?? 'Open a ticket in this category.'}`
          )
          .join('\n')
      );

    await channel.send({ embeds: [embed], components: [row] });
    await safeReply(interaction, { content: `Ticket panel posted in ${channel}.`, ephemeral: true });
  }
};
