import { assertStaff } from '../../utils/permissions.js';
import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'notes-submit',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    const [applicationId] = parsed.params;
    const application = await client.container.services.whitelistService.addReviewerNotes({
      guild: interaction.guild,
      applicationId,
      reviewerId: interaction.user.id,
      notes: interaction.fields.getTextInputValue('reviewer_notes')
    });

    await safeReply(interaction, {
      content: `Reviewer notes updated for application \`${application.id}\`.`
    });
  }
};
