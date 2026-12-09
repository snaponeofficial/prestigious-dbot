import { assertVoucherActor } from '../../utils/permissions.js';
import { safeReply } from '../../../../utils/respond.js';

export default {
  id: 'voucher-submit',
  async execute({ client, interaction, parsed }) {
    assertVoucherActor(interaction.member);
    const [applicationId] = parsed.params;
    const application = await client.container.services.whitelistService.setVoucher({
      guild: interaction.guild,
      applicationId,
      voucherInput: interaction.fields.getTextInputValue('voucher_input'),
      actorId: interaction.user.id
    });

    await safeReply(interaction, {
      content: `Voucher set successfully for application \`${application.id}\`.`
    });
  }
};
