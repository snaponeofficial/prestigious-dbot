import { safeReply } from '../../../../utils/respond.js';
import { ValidationError } from '../../../../utils/errors.js';

export default {
  id: 'application-submit',
  async execute({ client, interaction }) {
    const service = client.container.services.whitelistService;
    try {
      const application = await service.createApplication({
        guild: interaction.guild,
        applicant: interaction.user,
        inGameName: interaction.fields.getTextInputValue('in_game_name'),
        voucherInput: interaction.fields.getTextInputValue('voucher_input'),
        extraInfo: interaction.fields.getTextInputValue('extra_info')
      });

      await safeReply(interaction, {
        content: `Application submitted successfully. Your application ID is \`${application.id}\`.`
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        await safeReply(interaction, { content: error.message, ephemeral: true });
      } else {
        await safeReply(interaction, { content: 'Something went wrong submitting your application.', ephemeral: true });
        throw error;
      }
    }
  }
};
