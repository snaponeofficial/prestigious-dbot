import { assertStaff } from '../../utils/permissions.js';
import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'approve',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
    }
    const [applicationId] = parsed.params;
    const application = await client.container.services.whitelistService.approve({
      guild: interaction.guild,
      applicationId,
      reviewer: interaction.member
    });

    await safeReply(interaction, {
      content: `Application \`${application.id}\` has been approved and the whitelist role was assigned.`
    });
  }
};
