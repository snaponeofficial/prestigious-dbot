import { buildTranscript } from '../../modules/tickets/ticketService.js';
import { AttachmentBuilder } from 'discord.js';
import { safeReply } from '../../utils/respond.js';

export default {
  id: 'ticket-transcript',
  async execute({ interaction }) {
    if (!interaction.channel) return;
    const transcriptBuffer = await buildTranscript(interaction.channel).catch(() => null);
    if (!transcriptBuffer) {
      return safeReply(interaction, { content: 'Could not build transcript.', ephemeral: true });
    }
    const file = new AttachmentBuilder(transcriptBuffer, { name: 'transcript.txt' });
    await interaction.channel.send({ files: [file] }).catch(() => null);
    await safeReply(interaction, { content: 'Transcript generated.', ephemeral: true });
  }
};
