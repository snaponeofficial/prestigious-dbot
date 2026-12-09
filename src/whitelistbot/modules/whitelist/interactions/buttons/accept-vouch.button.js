import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'accept-vouch',
  async execute({ client, interaction, parsed }) {
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
    }
    const [applicationId] = parsed.params;
    const application = await client.container.services.whitelistService.getApplicationById(applicationId);

    if (!application || !application.voucherId) {
      return safeReply(interaction, { content: 'This application has no voucher assigned yet.' });
    }

    if (interaction.user.id !== application.voucherId) {
      return safeReply(interaction, { content: 'Only the assigned voucher can accept this vouch.' });
    }

    const updated = await client.container.services.whitelistService.acceptVoucher({
      guild: interaction.guild,
      applicationId,
      actorId: interaction.user.id
    });

    await safeReply(interaction, { content: `You accepted vouching for application \`${updated.id}\`.` });
  }
};
