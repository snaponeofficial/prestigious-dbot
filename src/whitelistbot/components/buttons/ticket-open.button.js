import { createTicketChannel, postTicketWelcome } from '../../modules/tickets/ticketService.js';
import { safeReply } from '../../utils/respond.js';

export default {
  id: 'ticket-open',
  async execute({ client, interaction, parsed }) {
    const categoryId = parsed.params[0];
    const { channel: ticketChannel, categoryConfig } = await createTicketChannel(interaction.guild, categoryId, interaction.member);

    const row = {
      type: 1,
      components: [
        { type: 2, style: 4, custom_id: 'ticket-close', label: 'Close Ticket' },
        { type: 2, style: 2, custom_id: 'ticket-transcript', label: 'Transcript' }
      ]
    };

    await postTicketWelcome(ticketChannel, interaction.user, categoryConfig.label);
    await ticketChannel.send({ components: [row] });
    await safeReply(interaction, { content: `Ticket created: ${ticketChannel}`, ephemeral: true });
  }
};
