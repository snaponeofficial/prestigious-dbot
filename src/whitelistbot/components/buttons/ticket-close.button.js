import { safeReply } from '../../utils/respond.js';
import { buildTranscriptHtml } from '../../modules/tickets/ticketService.js';
import { AttachmentBuilder } from 'discord.js';
import { config } from '../../config/index.js';
import { parseTicketTopic } from '../../modules/tickets/ticketService.js';

export default {
  id: 'ticket-close',
  async execute({ interaction }) {
    if (!interaction.channel) return;

    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
    }

    // acknowledge before deletion
    await safeReply(interaction, { content: 'Closing ticket and generating transcript...', ephemeral: true }).catch(() => null);

    const transcriptHtml = await buildTranscriptHtml(interaction.channel);
    const attachments = [];
    if (transcriptHtml) attachments.push(new AttachmentBuilder(transcriptHtml, { name: 'transcript.html' }));

    const openerId = interaction.channel.topic?.match(/(\d{17,20})/)?.[1] ?? null;
    const info = parseTicketTopic(interaction.channel.topic);
    const details = [
      `Owner: ${openerId ? `<@${openerId}>` : 'Unknown'}`,
      `Closed By: ${interaction.user.tag}`,
      `Type: ${info.category}`,
      `Closed At: <t:${Math.floor(Date.now() / 1000)}:F>`,
      `Reason: (none provided)`
    ].join('\n');

    if (openerId) {
      const opener = await interaction.client.users.fetch(openerId).catch(() => null);
      if (opener && attachments.length) {
        await opener
          .send({ content: `Here is the transcript of your ticket.\n${details}`, files: attachments })
          .catch(() => null);
      }
    }

    // log to staff channel with details
    if (config.tickets.logChannelId) {
      const logChannel = await interaction.client.channels.fetch(config.tickets.logChannelId).catch(() => null);
      if (logChannel?.isTextBased()) {
        await logChannel
          .send({
            content: `Transcript for ${interaction.channel.name} (closed by ${interaction.user.tag})\n${details}`,
            files: attachments.length ? attachments : undefined
          })
          .catch(() => null);
      }
    }

    // final message in channel
    await interaction.channel
      .send({ content: 'Transcript generated. Closing channel...', files: attachments.length ? attachments : undefined })
      .catch(() => null);

    await interaction.channel.delete('Ticket closed').catch(() => null);
  }
};
