import { AttachmentBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';
import { buildTranscriptHtml, parseTicketTopic } from '../../modules/tickets/ticketService.js';
import { config } from '../../config/index.js';

export default {
  id: 'ticket-close-reason-modal',
  async execute({ interaction }) {
    if (!interaction.channel) return;
    const reason = interaction.fields.getTextInputValue('reason');

    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
    }

    const openerId = interaction.channel.topic?.match(/(\d{17,20})/)?.[1];
    const transcriptHtml = await buildTranscriptHtml(interaction.channel);
    const attachments = [];
    if (transcriptHtml) attachments.push(new AttachmentBuilder(transcriptHtml, { name: 'transcript.html' }));

    const info = parseTicketTopic(interaction.channel.topic);
    const details = [
      `Owner: ${openerId ? `<@${openerId}>` : 'Unknown'}`,
      `Closed By: ${interaction.user.tag}`,
      `Type: ${info.category}`,
      `Closed At: <t:${Math.floor(Date.now() / 1000)}:F>`,
      `Reason: ${reason}`
    ].join('\n');
    if (openerId) {
      const opener = await interaction.client.users.fetch(openerId).catch(() => null);
      if (opener) {
        const payload = { content: `Your ticket was closed.\n${details}`, files: attachments };
        await opener.send(payload).catch(() => null);
      }
    }

    if (config.tickets.logChannelId) {
      const logChannel = await interaction.client.channels.fetch(config.tickets.logChannelId).catch(() => null);
      if (logChannel?.isTextBased()) {
        await logChannel
          .send({
            content: `Ticket closed with reason by ${interaction.user.tag}.\n${details}`,
            files: attachments.length ? attachments : undefined
          })
          .catch(() => null);
      }
    }

    await interaction.channel
      .send({ content: `Ticket closed. Reason: ${reason}`, files: attachments.length ? attachments : undefined })
      .catch(() => null);

    await interaction.channel.delete('Ticket closed with reason').catch(() => null);
  }
};
