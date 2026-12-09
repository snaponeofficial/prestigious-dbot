import { safeReply } from '../../../../utils/respond.js';
import { assertStaff } from '../../utils/permissions.js';

export default {
  id: 'refresh',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    const [applicationId] = parsed.params;
    await client.container.services.whitelistService.syncReviewMessage(interaction.guild, applicationId);
    await safeReply(interaction, { content: `Application \`${applicationId}\` has been refreshed.` });
  }
};
