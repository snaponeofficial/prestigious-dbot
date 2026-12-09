import { assertStaff } from '../../utils/permissions.js';
import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'deny',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);

    if (interaction.deferred || interaction.replied) {
      await safeReply(interaction, { content: 'This action is no longer available for this interaction.', ephemeral: true });
      return;
    }

    const [applicationId] = parsed.params;
    const modal = client.container.services.whitelistService.createDenyModal(applicationId);
    await interaction.showModal(modal);
  }
};
