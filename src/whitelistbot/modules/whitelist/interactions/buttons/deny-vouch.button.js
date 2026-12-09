import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'deny-vouch',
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
      return safeReply(interaction, { content: 'Only the assigned voucher can deny this vouch.' });
    }

    const updated = await client.container.services.whitelistService.denyVoucher({
      guild: interaction.guild,
      applicationId,
      actorId: interaction.user.id
    });

    await safeReply(interaction, { content: `You denied vouching for application \`${updated.id}\`. Voucher cleared.` });
  }
};
