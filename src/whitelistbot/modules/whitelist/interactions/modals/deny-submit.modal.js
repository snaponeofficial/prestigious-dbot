import { assertStaff } from '../../utils/permissions.js';
import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'deny-submit',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    const [applicationId] = parsed.params;
    const application = await client.container.services.whitelistService.deny({
      guild: interaction.guild,
      applicationId,
      reviewerId: interaction.user.id,
      reason: interaction.fields.getTextInputValue('deny_reason')
    });

    await safeReply(interaction, {
      content: `Application \`${application.id}\` has been denied.`
    });
  }
};
