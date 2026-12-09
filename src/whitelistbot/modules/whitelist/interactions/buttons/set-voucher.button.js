import { assertVoucherActor } from '../../utils/permissions.js';

export default {
  id: 'set-voucher',
  async execute({ client, interaction, parsed }) {
    assertVoucherActor(interaction.member);
    const [applicationId] = parsed.params;
    const modal = client.container.services.whitelistService.createVoucherModal(applicationId);
    await interaction.showModal(modal);
  }
};
