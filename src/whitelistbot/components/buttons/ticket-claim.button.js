import { safeReply } from '../../utils/respond.js';
import { assertStaff } from '../../modules/whitelist/utils/permissions.js';

export default {
  id: 'ticket-claim',
  async execute({ interaction }) {
    assertStaff(interaction.member);

    if (!interaction.channel) return;
    const claimedBy = interaction.user.tag;

    await interaction.channel.setTopic(
      `${interaction.channel.topic || ''} | Claimed by ${claimedBy}`
    ).catch(() => null);

    await interaction.channel.send({ content: `🔒 Ticket claimed by **${claimedBy}**.` }).catch(() => null);
    await safeReply(interaction, { content: 'You claimed this ticket.', ephemeral: true });
  }
};
