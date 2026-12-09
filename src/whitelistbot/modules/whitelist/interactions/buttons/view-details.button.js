import { EmbedBuilder } from 'discord.js';
import { safeReply } from '../../../../utils/respond.js';
import { assertStaff } from '../../utils/permissions.js';

export default {
  id: 'view-details',
  async execute({ client, interaction, parsed }) {
    assertStaff(interaction.member);
    const [applicationId] = parsed.params;
    const service = client.container.services.whitelistService;
    const application = await service.getApplicationById(applicationId);
    const details = new EmbedBuilder()
      .setColor(0x94a3b8)
      .setTitle(`Application ${application.id}`)
      .addFields(
        { name: 'Applicant', value: `<@${application.applicantId}>`, inline: true },
        { name: 'Voucher', value: application.voucherId ? `<@${application.voucherId}>` : 'None', inline: true },
        { name: 'Status', value: application.status, inline: true },
        { name: 'Extra Info', value: application.extraInfo || 'None', inline: false },
        { name: 'Reviewer Notes', value: application.reviewerNotes || 'None', inline: false },
        { name: 'Deny Reason', value: application.denyReason || 'None', inline: false }
      );

    await safeReply(interaction, { embeds: [details] });
  }
};
