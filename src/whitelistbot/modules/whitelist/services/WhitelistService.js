import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} from 'discord.js';
import { ApplicationStatus, FinalizedStatuses } from '../constants/applicationStatus.js';
import { ValidationError } from '../../../utils/errors.js';
import { assertManageableRole } from '../utils/permissions.js';
import { buildApplicationReviewMessage } from '../embeds/applicationEmbed.js';
import { createCustomId } from '../utils/customIds.js';
import { logger } from '../../../logger/index.js';

function createApplicationId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.toUpperCase();
}

export class WhitelistService {
  constructor({ client, config, applicationRepository, whitelistLogService }) {
    this.client = client;
    this.config = config;
    this.applicationRepository = applicationRepository;
    this.whitelistLogService = whitelistLogService;
  }

  createApplicationModal(defaultVoucher = '') {
    return new ModalBuilder()
      .setCustomId(createCustomId('application-submit'))
      .setTitle('Whitelist Application')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('in_game_name')
            .setLabel('In-game Name')
            .setStyle(TextInputStyle.Short)
            .setMinLength(2)
            .setMaxLength(32)
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('voucher_input')
            .setLabel('Voucher Mention or User ID')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('@member or 1234567890')
            .setValue(defaultVoucher)
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('extra_info')
            .setLabel('Extra Info')
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(1000)
            .setRequired(false)
        )
      );
  }

  createVoucherModal(applicationId) {
    return new ModalBuilder()
      .setCustomId(createCustomId('voucher-submit', applicationId))
      .setTitle('Set Voucher')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('voucher_input')
            .setLabel('Voucher Mention or User ID')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('@member or 1234567890')
            .setRequired(true)
        )
      );
  }

  createDenyModal(applicationId) {
    return new ModalBuilder()
      .setCustomId(createCustomId('deny-submit', applicationId))
      .setTitle('Deny Application')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('deny_reason')
            .setLabel('Why are you denying this application?')
            .setStyle(TextInputStyle.Paragraph)
            .setMinLength(3)
            .setMaxLength(1000)
            .setRequired(true)
        )
      );
  }

  createReviewerNotesModal(applicationId) {
    return new ModalBuilder()
      .setCustomId(createCustomId('notes-submit', applicationId))
      .setTitle('Reviewer Notes')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('reviewer_notes')
            .setLabel('Internal reviewer notes')
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(1000)
            .setRequired(true)
        )
      );
  }

  async createApplication({ guild, applicant, inGameName, extraInfo, voucherInput }) {
    const now = new Date();
    if (!voucherInput) {
      throw new ValidationError('Voucher is required. Mention or provide the ID of at least one voucher.');
    }

    const { voucherId, matchedInput } = await this.resolveVoucherId(guild, voucherInput, applicant.id);
    const status = ApplicationStatus.AWAITING_VOUCH;
    const application = await this.applicationRepository.create({
      id: createApplicationId(),
      guildId: guild.id,
      applicantId: applicant.id,
      applicantTag: applicant.tag,
      inGameName,
      extraInfo: extraInfo || null,
      voucherId,
      voucherAccepted: false,
      status,
      reviewerId: null,
      reviewerNotes: null,
      denyReason: null,
      messageId: null,
      channelId: null,
      createdAt: now,
      updatedAt: now,
      approvedAt: null,
      deniedAt: null
    });

    const reviewChannel = await guild.channels.fetch(this.config.whitelist.channelId);
    if (!reviewChannel?.isTextBased()) {
      throw new ValidationError('Whitelist review channel is not available or not text-based.');
    }

    const context = await this.getEmbedContext(guild, application);
    const reviewMessage = await reviewChannel.send(buildApplicationReviewMessage(application, context));

    const updated = await this.applicationRepository.update(application.id, {
      messageId: reviewMessage.id,
      channelId: reviewChannel.id,
      updatedAt: new Date()
    });

    await this.sendApplicantDM(applicant, {
      type: 'submitted',
      inGameName,
      voucherId,
      guildName: guild.name
    });

    await this.whitelistLogService.logAction({
      guild,
      title: 'Application Created',
      description: `<@${applicant.id}> submitted application \`${application.id}\`.`,
      fields: [
        { name: 'In-game Name', value: inGameName, inline: true },
        { name: 'Voucher', value: `<@${voucherId}>${matchedInput ? ` (from: ${matchedInput})` : ''}`, inline: true },
        { name: 'Status', value: status, inline: true }
      ]
    });

    return updated;
  }

  async setVoucher({ guild, applicationId, voucherInput, actorId }) {
    const application = await this.getRequiredApplication(applicationId);
    this.ensureActionable(application);

    const voucherId = await this.resolveVoucherId(guild, voucherInput, application.applicantId);
    const updated = await this.applicationRepository.update(application.id, {
      voucherId,
      voucherAccepted: false,
      status: ApplicationStatus.AWAITING_VOUCH,
      reviewerId: actorId,
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);
    await this.whitelistLogService.logAction({
      guild,
      title: 'Voucher Set',
      description: `<@${actorId}> set voucher <@${voucherId}> for application \`${application.id}\`.`
    });

    return updated;
  }

  async acceptVoucher({ guild, applicationId, actorId }) {
    const application = await this.getRequiredApplication(applicationId);
    this.ensureActionable(application);

    if (!application.voucherId || application.voucherId !== actorId) {
      throw new ValidationError('Only the assigned voucher can accept this application.');
    }

    const updated = await this.applicationRepository.update(application.id, {
      voucherAccepted: true,
      status: ApplicationStatus.VOUCHED,
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);
    await this.whitelistLogService.logAction({
      guild,
      title: 'Voucher Accepted',
      description: `<@${actorId}> accepted vouch for application \`${application.id}\`.`
    });

    return updated;
  }

  async denyVoucher({ guild, applicationId, actorId }) {
    const application = await this.getRequiredApplication(applicationId);
    this.ensureActionable(application);

    if (!application.voucherId || application.voucherId !== actorId) {
      throw new ValidationError('Only the assigned voucher can deny this application.');
    }

    const updated = await this.applicationRepository.update(application.id, {
      voucherId: null,
      voucherAccepted: false,
      status: ApplicationStatus.PENDING,
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);
    await this.whitelistLogService.logAction({
      guild,
      title: 'Voucher Denied',
      description: `<@${actorId}> denied vouch for application \`${application.id}\`.`
    });

    return updated;
  }

  async approve({ guild, applicationId, reviewer }) {
    const application = await this.getRequiredApplication(applicationId);
    this.ensureReviewable(application);
    assertManageableRole(guild, this.config.whitelist.whitelistRoleId);

    const member = await guild.members.fetch(application.applicantId).catch(() => null);
    if (!member) {
      throw new ValidationError('The applicant is no longer in the guild.');
    }

    const whitelistRole = guild.roles.cache.get(this.config.whitelist.whitelistRoleId);
    if (whitelistRole) {
      await member.roles.add(whitelistRole, `Whitelist approved by ${reviewer.user.tag}`).catch(() => null);
    } else {
      throw new ValidationError('Configured whitelist role does not exist.');
    }

    if (this.config.whitelist.unverifiedRoleId) {
      const unverifiedRole = guild.roles.cache.get(this.config.whitelist.unverifiedRoleId);
      if (unverifiedRole && member.roles.cache.has(unverifiedRole.id)) {
        await member.roles.remove(unverifiedRole, 'Whitelist approved').catch(() => null);
      }
    }

    const updated = await this.applicationRepository.update(application.id, {
      status: ApplicationStatus.APPROVED,
      reviewerId: reviewer.id,
      approvedAt: new Date(),
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);
    await this.sendApplicantDM(member, {
      type: 'approved',
      inGameName: application.inGameName,
      voucherId: application.voucherId,
      guildName: guild.name
    });
    const renameResult = await this.maybeRenameMember(member, application.inGameName);
    await this.whitelistLogService.logAction({
      guild,
      title: 'Application Approved',
      description: `<@${reviewer.id}> approved application \`${application.id}\`.`,
      fields: [
        { name: 'Applicant', value: `<@${application.applicantId}>`, inline: true },
        { name: 'Voucher', value: `<@${application.voucherId}>`, inline: true },
        ...(renameResult?.ok
          ? [{ name: 'Nickname', value: `Renamed to "${renameResult.nickname}"`, inline: true }]
          : renameResult
            ? [{ name: 'Nickname', value: `Not changed (${renameResult.reason})`, inline: true }]
            : [])
      ]
    });

    return updated;
  }

  async deny({ guild, applicationId, reviewerId, reason }) {
    const application = await this.getRequiredApplication(applicationId);
    this.ensureDeniable(application);

    const updated = await this.applicationRepository.update(application.id, {
      status: ApplicationStatus.DENIED,
      reviewerId,
      denyReason: reason,
      deniedAt: new Date(),
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);

    const member = await guild.members.fetch(application.applicantId).catch(() => null);
    if (member) {
      await this.sendApplicantDM(member, {
        type: 'denied',
        inGameName: application.inGameName,
        reason,
        guildName: guild.name
      });
    }

    await this.whitelistLogService.logAction({
      guild,
      title: 'Application Denied',
      description: `<@${reviewerId}> denied application \`${application.id}\`.`,
      fields: [{ name: 'Reason', value: reason, inline: false }]
    });

    return updated;
  }

  async addReviewerNotes({ guild, applicationId, reviewerId, notes }) {
    const application = await this.getRequiredApplication(applicationId);
    const updated = await this.applicationRepository.update(application.id, {
      reviewerNotes: notes,
      reviewerId,
      updatedAt: new Date()
    });

    await this.syncReviewMessage(guild, updated);
    await this.whitelistLogService.logAction({
      guild,
      title: 'Reviewer Notes Updated',
      description: `<@${reviewerId}> updated reviewer notes for application \`${application.id}\`.`
    });

    return updated;
  }

  async syncReviewMessage(guild, applicationOrId) {
    const application =
      typeof applicationOrId === 'string' ? await this.getRequiredApplication(applicationOrId) : applicationOrId;

    if (!application.messageId || !application.channelId) {
      return application;
    }

    const channel = await guild.channels.fetch(application.channelId).catch(() => null);
    if (!channel?.isTextBased()) {
      logger.warn('whitelist', 'Review channel missing during sync.', { applicationId: application.id });
      return application;
    }

    const message = await channel.messages.fetch(application.messageId).catch(() => null);
    if (!message) {
      logger.warn('whitelist', 'Review message missing during sync.', { applicationId: application.id });
      return application;
    }

    const context = await this.getEmbedContext(guild, application);
    await message.edit(buildApplicationReviewMessage(application, context));
    return application;
  }

  async getApplicationById(applicationId) {
    return this.applicationRepository.findById(applicationId);
  }

  async getLatestApplication(guildId, applicantId) {
    return this.applicationRepository.findLatestByApplicant(guildId, applicantId);
  }

  async getEmbedContext(guild, application) {
    const member = await guild.members.fetch(application.applicantId).catch(() => null);
    const totalApplies = await this.applicationRepository.countByApplicant(guild.id, application.applicantId);

    return {
      joinedAt: member?.joinedAt ?? null,
      totalApplies,
      applicantAvatar: member?.displayAvatarURL({ size: 128 }) ?? member?.user?.displayAvatarURL({ size: 128 }) ?? null
    };
  }

  async getRequiredApplication(applicationId) {
    const application = await this.applicationRepository.findById(applicationId);
    if (!application) {
      throw new ValidationError('That application could not be found.');
    }

    return application;
  }

  ensureActionable(application) {
    if (FinalizedStatuses.includes(application.status)) {
      throw new ValidationError('This application is already finalized and can no longer be changed.');
    }
  }

  ensureReviewable(application) {
    if (application.status === ApplicationStatus.APPROVED) {
      throw new ValidationError('This application has already been approved.');
    }

    if (application.status === ApplicationStatus.DENIED) {
      throw new ValidationError('This application has already been denied.');
    }

    if (!application.voucherId || !application.voucherAccepted) {
      throw new ValidationError('This application must have a voucher who has accepted before approval or denial.');
    }
  }

  ensureDeniable(application) {
    if (application.status === ApplicationStatus.APPROVED) {
      throw new ValidationError('This application has already been approved.');
    }
    if (application.status === ApplicationStatus.DENIED) {
      throw new ValidationError('This application has already been denied.');
    }
  }

  async resolveVoucherId(guild, input, applicantId) {
    const cleaned = String(input)
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[<>@!]/g, '');

    const candidates = cleaned
      .split(/[,\s]+/)
      .map((c) => c.trim())
      .filter(Boolean);

    if (!candidates.length) {
      throw new ValidationError('Please provide at least one voucher mention or user ID (separate multiple with spaces/commas).');
    }

    const errors = [];
    for (const candidate of candidates) {
      if (!this.config.whitelist.allowSelfVouch && candidate === applicantId) {
        errors.push('Applicants cannot vouch for themselves.');
        continue;
      }

      const voucher = await guild.members.fetch(candidate).catch(() => null);
      if (!voucher) {
        errors.push(`Voucher ${candidate} is not a guild member.`);
        continue;
      }

      if (this.config.whitelist.preventBotVoucher && voucher.user.bot) {
        errors.push('Bots cannot be used as vouchers.');
        continue;
      }

      if (
        this.config.whitelist.requireVoucherRole &&
        !this.config.whitelist.voucherRoleIds.some((roleId) => voucher.roles.cache.has(roleId))
      ) {
        errors.push(`Voucher ${candidate} lacks the required voucher role.`);
        continue;
      }

      if (this.config.whitelist.preventDuplicateVouches) {
        const latest = await this.applicationRepository.findLatestByApplicant(guild.id, applicantId);
        if (latest?.voucherId && latest.voucherId === voucher.id) {
          errors.push('Duplicate voucher assignments are blocked by configuration.');
          continue;
        }
      }

      return { voucherId: voucher.id, matchedInput: candidate };
    }

    throw new ValidationError(errors[0] ?? 'No valid voucher found from the provided input.');
  }

  async sendApplicantDM(user, payload) {
    if (!this.config.whitelist.enableApplicantDMs) return;
    if (!user) return;

    const { type, inGameName, voucherId, reason, guildName } = payload;
    const embed = new EmbedBuilder();

    if (type === 'submitted') {
      embed
        .setColor(0x3b82f6)
        .setTitle('Application Submitted')
        .setDescription(
          `Your application for **${inGameName}** has been submitted.${
            voucherId ? `\nWaiting for <@${voucherId}> to accept the vouch.` : ''
          }`
        );
    } else if (type === 'approved') {
      embed
        .setColor(0x22c55e)
        .setTitle('Application Approved')
        .setDescription(`Your application for **${inGameName}** has been approved.`);
    } else if (type === 'denied') {
      embed
        .setColor(0xef4444)
        .setTitle('Application Denied')
        .setDescription(
          `Your application for **${inGameName}** has been denied.${
            reason ? `\nReason: ${reason}` : ''
          }`
        );
    }

    embed.setFooter({ text: guildName ?? 'Whitelist' }).setTimestamp();

    await user
      .send({ embeds: [embed] })
      .catch(() => null);
  }

  async maybeRenameMember(member, inGameName) {
    const botMember = member.guild.members.me;
    if (!botMember) return { ok: false, reason: 'bot member missing' };
    if (!botMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      return { ok: false, reason: 'missing Manage Nicknames' };
    }
    if (botMember.roles.highest.comparePositionTo(member.roles.highest) <= 0) {
      return { ok: false, reason: 'bot role below applicant' };
    }

    const nickname = String(inGameName ?? '').trim().slice(0, 32);
    if (!nickname) return { ok: false, reason: 'empty in-game name' };

    try {
      await member.setNickname(nickname, 'Whitelist approved: set to in-game name');
      return { ok: true, nickname };
    } catch (error) {
      logger.warn('whitelist', 'Failed to rename member after approval.', {
        memberId: member.id,
        error: error.message
      });
      return { ok: false, reason: error.message };
    }
  }
}
