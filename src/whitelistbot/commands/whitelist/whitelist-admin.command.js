import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder
} from 'discord.js';
import { buildApplicationPanel } from '../../modules/whitelist/embeds/applicationEmbed.js';
import { assertStaff } from '../../modules/whitelist/utils/permissions.js';
import { ValidationError } from '../../utils/errors.js';

async function findExistingPanel(channel) {
  const pinned = await channel.messages.fetchPinned().catch(() => null);
  if (!pinned) return null;

  for (const message of pinned.values()) {
    if (message.author.id !== channel.client.user.id) continue;
    const hasApplyButton = message.components?.some((row) =>
      row.components?.some((component) => component.customId?.startsWith('whitelist:apply-start'))
    );
    if (hasApplyButton) return message;
  }

  return null;
}

export default {
  data: new SlashCommandBuilder()
    .setName('whitelist-admin')
    .setDescription('Staff-only whitelist controls.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((subcommand) =>
      subcommand
        .setName('panel')
        .setDescription('Post the whitelist application panel.')
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Channel to post panel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('view')
        .setDescription('View an application by ID or latest for a user.')
        .addStringOption((option) => option.setName('application_id').setDescription('Application ID'))
        .addUserOption((option) => option.setName('user').setDescription('User to view latest application for'))
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('sync')
        .setDescription('Refresh a review message from database state.')
        .addStringOption((option) => option.setName('application_id').setDescription('Application ID').setRequired(true))
    )
    .addSubcommand((subcommand) => subcommand.setName('config').setDescription('Show active whitelist configuration.')),

  async execute({ client, interaction }) {
    const service = client.container.services.whitelistService;
    const subcommand = interaction.options.getSubcommand();

    assertStaff(interaction.member);

    if (subcommand === 'panel') {
      const targetChannel = interaction.options.getChannel('channel') ?? interaction.channel;
      if (!targetChannel?.isTextBased() || targetChannel.isThread()) {
        await interaction.reply({ content: 'Select a text channel.', ephemeral: true });
        return;
      }

      const existing = await findExistingPanel(targetChannel);
      if (existing) {
        await existing.edit(buildApplicationPanel()).catch(() => null);
        await existing.unpin().catch(() => null);
        await existing.pin().catch(() => null);
        await interaction.reply({ content: 'Whitelist panel refreshed and pinned to top.', ephemeral: true });
        return;
      }

      const message = await targetChannel.send(buildApplicationPanel());
      await message.pin().catch(() => null);
      await interaction.reply({ content: 'Whitelist panel posted and pinned to top.', ephemeral: true });
      return;
    }

    if (subcommand === 'view') {
      const applicationId = interaction.options.getString('application_id');
      const user = interaction.options.getUser('user');

      const application = applicationId
        ? await service.getApplicationById(applicationId)
        : user
          ? await service.getLatestApplication(interaction.guildId, user.id)
          : await service.getLatestApplication(interaction.guildId, interaction.user.id);

      if (!application) {
        await interaction.reply({ content: 'No matching whitelist application was found.', ephemeral: true });
        return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x38bdf8)
        .setTitle(`Whitelist Application ${application.id}`)
        .addFields(
          { name: 'Applicant', value: `<@${application.applicantId}>`, inline: true },
          { name: 'Status', value: application.status, inline: true },
          { name: 'Voucher', value: application.voucherId ? `<@${application.voucherId}>` : 'Not set', inline: true },
          { name: 'In-game Name', value: application.inGameName, inline: true },
          { name: 'Reason', value: application.denyReason || 'N/A', inline: false },
          { name: 'Notes', value: application.reviewerNotes || 'N/A', inline: false }
        );

      await interaction.reply({ embeds: [embed], ephemeral: true });
      return;
    }

    if (subcommand === 'sync') {
      const applicationId = interaction.options.getString('application_id', true);
      try {
        await service.syncReviewMessage(interaction.guild, applicationId);
        await interaction.reply({ content: `Application \`${applicationId}\` has been synchronized.`, ephemeral: true });
      } catch (error) {
        if (error instanceof ValidationError) {
          await interaction.reply({ content: error.message, ephemeral: true });
        } else {
          await interaction.reply({ content: 'Failed to sync that application.', ephemeral: true });
          throw error;
        }
      }
      return;
    }

    if (subcommand === 'config') {
      const whitelistConfig = client.container.config.whitelist;

      const embed = new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle('Whitelist Configuration')
        .addFields(
          { name: 'Whitelist Channel', value: `<#${whitelistConfig.channelId}>`, inline: true },
          { name: 'Whitelist Role', value: `<@&${whitelistConfig.whitelistRoleId}>`, inline: true },
          { name: 'Unverified Role', value: whitelistConfig.unverifiedRoleId ? `<@&${whitelistConfig.unverifiedRoleId}>` : 'Disabled', inline: true },
          { name: 'Staff Roles', value: whitelistConfig.staffRoleIds.map((id) => `<@&${id}>`).join(', ') || 'None', inline: false },
          { name: 'Voucher Roles', value: whitelistConfig.voucherRoleIds.map((id) => `<@&${id}>`).join(', ') || 'None', inline: false },
          { name: 'Allow Self Vouch', value: String(whitelistConfig.allowSelfVouch), inline: true },
          { name: 'Require Voucher Role', value: String(whitelistConfig.requireVoucherRole), inline: true },
          { name: 'Applicant DMs', value: String(whitelistConfig.enableApplicantDMs), inline: true }
        );

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
};
