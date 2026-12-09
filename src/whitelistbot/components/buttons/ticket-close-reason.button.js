import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';

export default {
  id: 'ticket-close-reason',
  async execute({ interaction }) {
    const modal = new ModalBuilder()
      .setCustomId('ticket-close-reason-modal')
      .setTitle('Close Ticket With Reason')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('reason')
            .setLabel('Reason')
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(500)
            .setRequired(true)
        )
      );

    await interaction.showModal(modal).catch(() => {
      safeReply(interaction, { content: 'Unable to open close reason form.', ephemeral: true });
    });
  }
};
