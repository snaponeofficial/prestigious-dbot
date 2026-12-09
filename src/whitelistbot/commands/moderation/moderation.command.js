import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ChatInputCommandInteraction
} from 'discord.js';
import { safeReply } from '../../utils/respond.js';

function ensureModerationTarget(actor, target) {
  if (actor.id === target.id) {
    throw new Error('You cannot moderate yourself.');
  }
  if (!target.moderatable) {
    throw new Error('I cannot moderate that member (role position or permissions).');
  }
}

async function withDeferred(interaction, fn) {
  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ ephemeral: true }).catch(() => null);
  }
  return fn();
}

export default {
  data: new SlashCommandBuilder()
    .setName('mod')
    .setDescription('Core moderation tools.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((sub) =>
      sub
        .setName('ban')
        .setDescription('Ban a member.')
        .addUserOption((opt) => opt.setName('user').setDescription('Member to ban').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason'))
        .addIntegerOption((opt) =>
          opt
            .setName('delete_days')
            .setDescription('Delete message history (0-7 days)')
            .setMinValue(0)
            .setMaxValue(7)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('kick')
        .setDescription('Kick a member.')
        .addUserOption((opt) => opt.setName('user').setDescription('Member to kick').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason'))
    )
    .addSubcommand((sub) =>
      sub
        .setName('timeout')
        .setDescription('Timeout a member.')
        .addUserOption((opt) => opt.setName('user').setDescription('Member to timeout').setRequired(true))
        .addIntegerOption((opt) =>
          opt
            .setName('minutes')
            .setDescription('Duration in minutes')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(10080)
        )
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason'))
    )
    .addSubcommand((sub) =>
      sub
        .setName('clear')
        .setDescription('Bulk delete recent messages.')
        .addIntegerOption((opt) =>
          opt
            .setName('count')
            .setDescription('Number of messages to delete (1-100)')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(100)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Target channel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('slowmode')
        .setDescription('Set slowmode for a channel.')
        .addIntegerOption((opt) =>
          opt
            .setName('seconds')
            .setDescription('Slowmode seconds (0 to disable)')
            .setRequired(true)
            .setMinValue(0)
            .setMaxValue(21600)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Target channel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    ),

  /**
   * @param {{ interaction: ChatInputCommandInteraction }} param0
   */
  async execute({ interaction }) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'ban') {
      return withDeferred(interaction, async () => {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason') ?? 'No reason provided';
        const deleteDays = interaction.options.getInteger('delete_days') ?? 0;
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) throw new Error('Member not found in this guild.');
        ensureModerationTarget(interaction.member, member);
        await member.ban({ reason, deleteMessageDays: deleteDays });
        return safeReply(interaction, { content: `Banned ${user.tag}. Reason: ${reason}` });
      }).catch((error) => safeReply(interaction, { content: `Ban failed: ${error.message}` }));
    }

    if (sub === 'kick') {
      return withDeferred(interaction, async () => {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason') ?? 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) throw new Error('Member not found in this guild.');
        ensureModerationTarget(interaction.member, member);
        await member.kick(reason);
        return safeReply(interaction, { content: `Kicked ${user.tag}. Reason: ${reason}` });
      }).catch((error) => safeReply(interaction, { content: `Kick failed: ${error.message}` }));
    }

    if (sub === 'timeout') {
      return withDeferred(interaction, async () => {
        const user = interaction.options.getUser('user', true);
        const minutes = interaction.options.getInteger('minutes', true);
        const reason = interaction.options.getString('reason') ?? 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) throw new Error('Member not found in this guild.');
        ensureModerationTarget(interaction.member, member);
        const ms = minutes * 60 * 1000;
        await member.timeout(ms, reason);
        return safeReply(interaction, { content: `Timed out ${user.tag} for ${minutes}m. Reason: ${reason}` });
      }).catch((error) => safeReply(interaction, { content: `Timeout failed: ${error.message}` }));
    }

    if (sub === 'clear') {
      return withDeferred(interaction, async () => {
        const count = interaction.options.getInteger('count', true);
        const channel =
          interaction.options.getChannel('channel') ??
          interaction.channel;

        if (!channel?.isTextBased?.() || channel.isThread()) {
          throw new Error('Select a text channel.');
        }

        const messages = await channel.bulkDelete(count, true);
        return safeReply(interaction, { content: `Deleted ${messages.size} messages in ${channel}.` });
      }).catch((error) => safeReply(interaction, { content: `Clear failed: ${error.message}` }));
    }

    if (sub === 'slowmode') {
      return withDeferred(interaction, async () => {
        const seconds = interaction.options.getInteger('seconds', true);
        const channel =
          interaction.options.getChannel('channel') ??
          interaction.channel;

        if (!channel?.isTextBased?.() || channel.isThread()) {
          throw new Error('Select a text channel.');
        }

        await channel.setRateLimitPerUser(seconds, 'Set via /mod slowmode');
        return safeReply(interaction, {
          content: seconds === 0 ? `Slowmode disabled in ${channel}.` : `Slowmode set to ${seconds}s in ${channel}.`
        });
      }).catch((error) => safeReply(interaction, { content: `Slowmode failed: ${error.message}` }));
    }
  }
};
