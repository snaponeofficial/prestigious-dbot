import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  inlineCode
} from 'discord.js';
import { ApplicationStatus, FinalizedStatuses } from '../constants/applicationStatus.js';
import { createCustomId } from '../utils/customIds.js';

const statusLabel = {
  [ApplicationStatus.PENDING]: 'Awaiting voucher',
  [ApplicationStatus.AWAITING_VOUCH]: 'Awaiting vouch acceptance',
  [ApplicationStatus.VOUCHED]: 'Vouched',
  [ApplicationStatus.APPROVED]: 'Approved',
  [ApplicationStatus.DENIED]: 'Denied'
};

function progressText(status) {
  switch (status) {
    case ApplicationStatus.PENDING:
      return '● ○ ○ Awaiting vouch';
    case ApplicationStatus.AWAITING_VOUCH:
      return '● ● ○ Voucher must accept';
    case ApplicationStatus.VOUCHED:
      return '● ● ○ Ready for decision';
    case ApplicationStatus.APPROVED:
      return '● ● ● Approved';
    case ApplicationStatus.DENIED:
      return '● ● ○ Denied';
    default:
      return 'Unknown';
  }
}
function formatUser(userId) {
  return userId ? `<@${userId}>` : 'Not set';
}

function buildComponents(application) {
  const finalized = FinalizedStatuses.includes(application.status);
  const voucherReady = Boolean(application.voucherId) && application.voucherAccepted;
  const awaitingAcceptance = Boolean(application.voucherId) && !application.voucherAccepted;

  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(createCustomId('accept-vouch', application.id))
        .setLabel('Accept Vouch')
        .setStyle(ButtonStyle.Success)
        .setDisabled(finalized || !awaitingAcceptance),
      new ButtonBuilder()
        .setCustomId(createCustomId('deny-vouch', application.id))
        .setLabel('Deny Vouch')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(finalized || !awaitingAcceptance),
      new ButtonBuilder()
        .setCustomId(createCustomId('approve', application.id))
        .setLabel('Approve')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(finalized || !voucherReady),
      new ButtonBuilder()
        .setCustomId(createCustomId('deny', application.id))
        .setLabel('Deny')
        .setStyle(ButtonStyle.Danger)
        .setDisabled(finalized || !voucherReady)
    )
  ];
}

export function buildApplicationReviewMessage(application, context = {}) {
  const embed = new EmbedBuilder()
    .setColor(0x3b82f6)
    .setAuthor({
      name: application.applicantTag,
      iconURL: context.applicantAvatar ?? null
    })
    .setTitle('Whitelist Application')
    .addFields(
      { name: 'Applicant', value: formatUser(application.applicantId), inline: true },
      { name: 'In-game Name', value: application.inGameName, inline: true },
      { name: 'Vouched By', value: formatUser(application.voucherId), inline: true },
      {
        name: 'Joined Server',
        value: context.joinedAt ? `<t:${Math.floor(context.joinedAt.getTime() / 1000)}:R>` : 'Unknown',
        inline: true
      },
      { name: 'Total Applies', value: String(context.totalApplies ?? 1), inline: true },
      { name: 'Status', value: statusLabel[application.status] ?? application.status, inline: true },
      { name: 'Progress', value: progressText(application.status), inline: false }
    )
    .setFooter({
      text: `ID ${inlineCode(application.id)} • ${
        application.updatedAt ? `<t:${Math.floor(new Date(application.updatedAt).getTime() / 1000)}:t>` : 'Updated recently'
      }`
    });

  const finalized = FinalizedStatuses.includes(application.status);

  return {
    embeds: [embed],
    components: finalized ? [] : buildComponents(application),
    content: application.voucherId ? `<@${application.voucherId}>` : undefined
  };
}

export function buildApplicationPanel() {
  const embed = new EmbedBuilder()
    .setColor(0x0f172a)
    .setTitle('Whitelist Applications')
    .setDescription(
      'Press **Apply** to open a modal and submit your whitelist form. Staff review uses voucher validation, buttons, and modals only.'
    );

  const components = [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(createCustomId('apply-start'))
        .setLabel('Apply')
        .setStyle(ButtonStyle.Success)
    )
  ];

  return { embeds: [embed], components };
}

