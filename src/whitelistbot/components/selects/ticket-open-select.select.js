import { createTicketChannel, postTicketWelcome } from '../../modules/tickets/ticketService.js';
import { safeReply } from '../../utils/respond.js';

export default {
  id: 'ticket-open-select',
  async execute({ interaction }) {
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
    }
    const value = interaction.values?.[0];
    if (!value) {
      return safeReply(interaction, { content: 'No ticket category selected.', ephemeral: true });
    }

    const { channel: ticketChannel, categoryConfig } = await createTicketChannel(
      interaction.guild,
      value,
      interaction.member
    );

    const row = {
      type: 1,
      components: [
        { type: 2, style: 4, custom_id: 'ticket-close', label: 'Close', emoji: { name: '🔒' } },
        { type: 2, style: 4, custom_id: 'ticket-close-reason', label: 'Close With Reason', emoji: { name: '📝' } },
        { type: 2, style: 3, custom_id: 'ticket-claim', label: 'Claim', emoji: { name: '🙋' } }
      ]
    };

    await postTicketWelcome(ticketChannel, interaction.user, categoryConfig.label);
    await ticketChannel.send({ components: [row] });
    await safeReply(interaction, { content: `Ticket created: ${ticketChannel}`, ephemeral: true });
  }
};
