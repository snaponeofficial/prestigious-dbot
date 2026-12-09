import { assertStaff } from '../../utils/permissions.js';

export default {
  id: 'add-note',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    const [applicationId] = parsed.params;
    const modal = client.container.services.whitelistService.createReviewerNotesModal(applicationId);
    await interaction.showModal(modal);
  }
};
